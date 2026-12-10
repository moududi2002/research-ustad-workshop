// backend/src/class/services/class-resources.service.ts
//
// Learning resources of a batch: YouTube videos (unlisted), links and notes.
// Admins (resources.manage) manage every batch; teachers only the batches
// they teach. Students see published resources of their own batches only.

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import {
  CreateResourceDto,
  UpdateResourceDto,
} from '../dto/class-academic.dto';
import {
  ClassBatch,
  ClassResource,
} from '../types/class-academic.types';
import { ClassSessionUser } from '../types/class.types';
import { parseDate, toObjectId } from '../utils/class-academic-helpers';
import {
  normalizeHttpsUrl,
  parseYoutubeId,
} from '../utils/class-schedule-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassCoursesService } from './class-courses.service';
import { ClassFilesService } from './class-files.service';
import { ClassFile, ClassFileInfo } from '../types/class-file.types';

@Injectable()
export class ClassResourcesService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly courses: ClassCoursesService,
    private readonly files: ClassFilesService,
  ) {}

  /* ------------------------------------------------------------ scope */

  private isStaffAdmin(user: ClassSessionUser) {
    return user.role === 'admin' || user.role === 'super_admin';
  }

  // Admin: every batch. Teacher: batches they teach (batch or class level).
  private async canManageBatch(user: ClassSessionUser, batch: ClassBatch) {
    if (this.isStaffAdmin(user)) return true;
    if (user.role !== 'teacher') return false;

    const me = new ObjectId(user.id);

    if ((batch.teacherIds ?? []).some((id) => id.equals(me))) return true;

    return (
      (await this.db.sessions().countDocuments({ batchId: batch._id, teacherIds: me })) > 0
    );
  }

  private async manageableBatch(user: ClassSessionUser, batchId: string) {
    const batch = await this.courses.findBatch(batchId);

    if (!(await this.canManageBatch(user, batch))) {
      throw new ForbiddenException('You are not assigned to this batch.');
    }

    return batch;
  }

  async batchOptions(user: ClassSessionUser) {
    let batches: ClassBatch[];

    if (this.isStaffAdmin(user)) {
      batches = await this.db.batches().find({}).sort({ createdAt: -1 }).toArray();
    } else {
      const me = new ObjectId(user.id);
      const sessions = await this.db
        .sessions()
        .find({ teacherIds: me }, { projection: { batchId: 1 } })
        .toArray();

      batches = await this.db
        .batches()
        .find({
          $or: [
            { teacherIds: me },
            { _id: { $in: sessions.map((s) => s.batchId) } },
          ],
        })
        .sort({ createdAt: -1 })
        .toArray();
    }

    const courses = await this.db
      .courses()
      .find({ _id: { $in: batches.map((b) => b.courseId) } })
      .toArray();

    const title = new Map(courses.map((c) => [c._id.toHexString(), c.title]));

    return {
      rows: batches.map((batch) => ({
        id: batch._id.toHexString(),
        code: batch.code,
        name: batch.name,
        courseTitle: title.get(batch.courseId.toHexString()) ?? '',
      })),
    };
  }

  /* ------------------------------------------------------------ shape */

  private toManage(resource: ClassResource, file: ClassFileInfo | null = null) {
    return {
      id: resource._id.toHexString(),
      title: resource.title,
      description: resource.description,
      type: resource.type,
      videoId: resource.videoId ?? null,
      url: resource.url ?? null,
      body: resource.body ?? null,
      file,
      sessionId: resource.sessionId ? resource.sessionId.toHexString() : null,
      status: resource.status,
      releaseAt: resource.releaseAt ?? null,
      createdAt: resource.createdAt,
    };
  }

  /* ----------------------------------------------------------- manage */

  async listForManage(user: ClassSessionUser, batchId: string) {
    const batch = await this.manageableBatch(user, batchId);

    const [resources, sessions] = await Promise.all([
      this.db.resources().find({ batchId: batch._id }).sort({ createdAt: -1 }).toArray(),
      this.db.sessions().find({ batchId: batch._id }).sort({ order: 1 }).toArray(),
    ]);

    const infos = await this.files.infoMap(resources.map((r) => r.fileId));

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      sessions: sessions.map((s) => ({ id: s._id.toHexString(), title: s.title })),
      rows: resources.map((r) => this.toManage(r, infos.get(r.fileId?.toHexString() ?? '') ?? null)),
    };
  }

  // Validates the type specific field and returns what to store.
  private contentFields(
    type: ClassResource['type'],
    input: { url?: string; body?: string },
  ) {
    if (type === 'youtube') {
      const videoId = parseYoutubeId(input.url);

      if (!videoId) {
        throw new BadRequestException(
          'Enter a valid YouTube link (watch, youtu.be, embed or live) or the 11 character video id.',
        );
      }

      return { videoId };
    }

    // An uploaded file is checked and attached by the caller.
    if (type === 'file') return {};

    if (type === 'link') {
      const url = normalizeHttpsUrl(input.url);

      if (!url) throw new BadRequestException('Enter a valid https:// link.');

      return { url };
    }

    const body = (input.body ?? '').trim();

    if (!body) throw new BadRequestException('Write the note text.');

    return { body };
  }

  private async sessionOfBatch(batch: ClassBatch, sessionId: string) {
    const session = await this.db
      .sessions()
      .findOne({ _id: toObjectId(sessionId, 'Class'), batchId: batch._id });

    if (!session) {
      throw new BadRequestException('The selected class does not belong to this batch.');
    }

    return session._id;
  }

  async create(
    user: ClassSessionUser,
    batchId: string,
    dto: CreateResourceDto,
    ip: string,
  ) {
    const batch = await this.manageableBatch(user, batchId);

    const now = new Date();

    let uploaded: ClassFile | null = null;

    if (dto.type === 'file') {
      if (!dto.fileId) throw new BadRequestException('Upload the file first.');

      uploaded = await this.files.check(dto.fileId, {
        purpose: 'resource',
        batchId: batch._id,
      });
    }

    const doc = {
      courseId: batch.courseId,
      batchId: batch._id,
      title: dto.title.trim(),
      description: (dto.description ?? '').trim(),
      type: dto.type,
      ...this.contentFields(dto.type, dto),
      ...(uploaded ? { fileId: uploaded._id } : {}),
      status: dto.status ?? 'draft',
      createdBy: user.id,
      createdAt: now,
      updatedAt: now,
    } as ClassResource;

    if (dto.sessionId) doc.sessionId = await this.sessionOfBatch(batch, dto.sessionId);

    const releaseAt = parseDate(dto.releaseAt);
    if (releaseAt) doc.releaseAt = releaseAt;

    const result = await this.db.resources().insertOne(doc);
    doc._id = result.insertedId;

    if (uploaded) await this.files.bind(uploaded._id, { type: 'resource', id: doc._id });

    await this.audit.record({
      action: 'resource.created',
      ...this.audit.actor(user),
      targetType: 'resource',
      targetId: doc._id.toHexString(),
      targetLabel: `${doc.title} (${batch.code})`,
      meta: { type: doc.type, status: doc.status },
      ip,
    });

    const infos = await this.files.infoMap([doc.fileId]);

    return { resource: this.toManage(doc, infos.get(doc.fileId?.toHexString() ?? '') ?? null) };
  }

  private async findForManage(user: ClassSessionUser, id: string) {
    const resource = await this.db
      .resources()
      .findOne({ _id: toObjectId(id, 'Resource') });

    if (!resource) throw new NotFoundException('Resource not found');

    const batch = await this.manageableBatch(user, resource.batchId.toHexString());

    return { resource, batch };
  }

  async update(
    user: ClassSessionUser,
    id: string,
    dto: UpdateResourceDto,
    ip: string,
  ) {
    const { resource, batch } = await this.findForManage(user, id);

    const set: Record<string, any> = { updatedAt: new Date() };
    const unset: Record<string, ''> = {};

    if (dto.title !== undefined) set.title = dto.title.trim();
    if (dto.description !== undefined) set.description = dto.description.trim();
    if (dto.status !== undefined) set.status = dto.status;

    let replaced: ClassFile | null = null;

    if (dto.fileId !== undefined) {
      if (resource.type !== 'file') {
        throw new BadRequestException('Only a file resource can have a file.');
      }

      replaced = await this.files.check(
        dto.fileId,
        { purpose: 'resource', batchId: batch._id },
        { type: 'resource', id: resource._id },
      );

      set.fileId = replaced._id;
    }

    // The type cannot change, only its content.
    if (resource.type !== 'file' && (dto.url !== undefined || dto.body !== undefined)) {
      Object.assign(
        set,
        this.contentFields(resource.type, {
          url: dto.url ?? (resource.type === 'link' ? resource.url : resource.videoId),
          body: dto.body ?? resource.body,
        }),
      );
    }

    if (dto.sessionId !== undefined) {
      if (dto.sessionId === null) unset.sessionId = '';
      else set.sessionId = await this.sessionOfBatch(batch, dto.sessionId);
    }

    const releaseAt = parseDate(dto.releaseAt);

    if (releaseAt === null) unset.releaseAt = '';
    else if (releaseAt) set.releaseAt = releaseAt;

    await this.db.resources().updateOne(
      { _id: resource._id },
      Object.keys(unset).length ? { $set: set, $unset: unset } : { $set: set },
    );

    await this.audit.record({
      action: 'resource.updated',
      ...this.audit.actor(user),
      targetType: 'resource',
      targetId: resource._id.toHexString(),
      targetLabel: `${set.title ?? resource.title} (${batch.code})`,
      meta: dto.status ? { status: dto.status } : undefined,
      ip,
    });

    if (replaced && !(resource.fileId && replaced._id.equals(resource.fileId))) {
      await this.files.bind(replaced._id, { type: 'resource', id: resource._id });
      await this.files.discard(resource.fileId);
    }

    const fresh = await this.db.resources().findOne({ _id: resource._id });
    const infos = await this.files.infoMap([fresh!.fileId]);

    return {
      resource: this.toManage(fresh!, infos.get(fresh!.fileId?.toHexString() ?? '') ?? null),
    };
  }

  async remove(user: ClassSessionUser, id: string, ip: string) {
    const { resource, batch } = await this.findForManage(user, id);

    await this.db.resources().deleteOne({ _id: resource._id });
    await this.files.discard(resource.fileId);

    await this.audit.record({
      action: 'resource.deleted',
      ...this.audit.actor(user),
      targetType: 'resource',
      targetId: resource._id.toHexString(),
      targetLabel: `${resource.title} (${batch.code})`,
      ip,
    });

    return { success: true };
  }

  /* ---------------------------------------------------------- student */

  // The student must be active / completed in the batch of a published course.
  private async assertStudentAccess(user: ClassSessionUser, batchId: ObjectId) {
    const enrollment = await this.db.enrollments().findOne({
      batchId,
      userId: new ObjectId(user.id),
      status: { $in: ['active', 'completed'] },
    });

    if (!enrollment) throw new NotFoundException('Resource not found');

    const course = await this.db
      .courses()
      .findOne({ _id: enrollment.courseId, status: 'published' });

    if (!course) throw new NotFoundException('Resource not found');
  }

  async studentList(user: ClassSessionUser, batchId: string) {
    const batchOid = toObjectId(batchId, 'Course');
    await this.assertStudentAccess(user, batchOid);

    const now = new Date();

    const resources = await this.db
      .resources()
      .find({ batchId: batchOid, status: 'published' })
      .sort({ createdAt: -1 })
      .toArray();

    const visible = resources.filter((r) => !r.releaseAt || r.releaseAt.getTime() <= now.getTime());
    const infos = await this.files.infoMap(visible.map((r) => r.fileId));

    return {
      serverNow: now,
      rows: visible
        .map((r) => ({
          id: r._id.toHexString(),
          title: r.title,
          description: r.description,
          type: r.type,
          sessionId: r.sessionId ? r.sessionId.toHexString() : null,
          // The video id is only sent from the watch endpoint.
          url: r.type === 'link' ? r.url ?? null : null,
          hasBody: r.type === 'note',
          file: infos.get(r.fileId?.toHexString() ?? '') ?? null,
        })),
    };
  }

  async studentWatch(user: ClassSessionUser, id: string) {
    const resource = await this.db
      .resources()
      .findOne({ _id: toObjectId(id, 'Resource') });

    if (!resource || resource.status !== 'published') {
      throw new NotFoundException('Resource not found');
    }

    if (resource.releaseAt && resource.releaseAt.getTime() > Date.now()) {
      throw new NotFoundException('Resource not found');
    }

    await this.assertStudentAccess(user, resource.batchId);

    const infos = await this.files.infoMap([resource.fileId]);

    return {
      resource: {
        id: resource._id.toHexString(),
        title: resource.title,
        description: resource.description,
        type: resource.type,
        videoId: resource.videoId ?? null,
        url: resource.url ?? null,
        body: resource.body ?? null,
        file: infos.get(resource.fileId?.toHexString() ?? '') ?? null,
        batchId: resource.batchId.toHexString(),
      },
      // Shown on top of the video so a leaked recording points back to the account.
      viewer: { name: user.fullName, studentId: user.studentId ?? user.email },
    };
  }
}