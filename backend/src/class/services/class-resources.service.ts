// backend/src/class/services/class-resources.service.ts
//
// Learning resources of a batch: YouTube videos (unlisted), links and notes.
// Admins (resources.manage) manage every batch; teachers only the batches
// they teach. Students see published resources of their own batches only.

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { CLASS_ALLOWED_ORIGINS } from '../config/class.constants';
import {
  CreateMuxUploadDto,
  CreateResourceDto,
  ResourceCommentDto,
  UpdateResourceDto,
} from '../dto/class-academic.dto';
import {
  ClassBatch,
  ClassResource,
  ResourceAudience,
  ResourceComment,
} from '../types/class-academic.types';
import {
  CreatorRole,
  ResourceAccess,
  resourceAccess,
  studentCanOpenNow,
  studentMaySee,
} from '../utils/class-resource-access';
import { ClassSessionUser } from '../types/class.types';
import { parseDate, toObjectId } from '../utils/class-academic-helpers';
import {
  normalizeHttpsUrl,
  parseYoutubeId,
} from '../utils/class-schedule-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassCoursesService } from './class-courses.service';
import { ClassFilesService } from './class-files.service';
import { ClassMuxService } from './class-mux.service';
import { ClassLinkNamesService } from './class-link-names.service';
import { throttle } from '../utils/rate-limit';
import { ClassFile, ClassFileInfo } from '../types/class-file.types';
import { avatarLookup } from '../utils/class-avatar-lookup';
import { avatarOf, type AvatarInfo } from '../utils/class-profile-helpers';

interface ManageExtra {
  canEdit: boolean;
  canComment: boolean;
  instruction: ClassFileInfo | null;
  origin: 'me' | 'admin' | 'teacher';
  creator: { name: string; role: string } | null;
  comments: Array<{ id: string; userId: string; name: string; role: string; text: string; at: Date; mine: boolean; avatar: AvatarInfo }>;
}

type Creators = Map<string, { role: CreatorRole; name: string; userRole: string; avatar: AvatarInfo }>;

@Injectable()
export class ClassResourcesService {
  private readonly logger = new Logger(ClassResourcesService.name);

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly courses: ClassCoursesService,
    private readonly files: ClassFilesService,
    private readonly names: ClassLinkNamesService,
    @Optional() private readonly mux?: ClassMuxService,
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

  private toManage(
    resource: ClassResource,
    file: ClassFileInfo | null = null,
    extra: ManageExtra = {
      canEdit: true,
      canComment: false,
      instruction: null,
      origin: 'admin',
      creator: null,
      comments: [],
    },
  ) {
    return {
      id: resource._id.toHexString(),
      title: resource.title,
      description: resource.description,
      type: resource.type,
      videoId: resource.videoId ?? null,
      url: resource.url ?? null,
      body: resource.body ?? null,
      file,
      mux:
        resource.type === 'mux'
          ? {
              status: resource.muxStatus ?? 'uploading',
              duration: resource.muxDuration ?? null,
              error: resource.muxError ?? null,
            }
          : null,
      sessionId: resource.sessionId ? resource.sessionId.toHexString() : null,
      // Admin / Super Admin note for the teachers of the class (never for students).
      instruction: extra.instruction,
      // A teacher changes only what he made himself; nobody but an Admin
      // changes an Admin's resource.
      canEdit: extra.canEdit,
      canComment: extra.canComment,
      // 'me' | 'admin' | 'teacher' (for a teacher: who made it).
      origin: extra.origin,
      // Only an Admin / Super Admin sees which teacher made a resource.
      creator: extra.creator,
      audience: resource.audience ?? 'all',
      isPresentation: !!resource.isPresentation,
      comments: extra.comments,
      status: resource.status,
      releaseAt: resource.releaseAt ?? null,
      createdAt: resource.createdAt,
    };
  }

  /* ------------------------------------------------- who sees what */

  // The classes of this batch that the user teaches ('all' for an Admin).
  private async myClasses(user: ClassSessionUser, batch: ClassBatch): Promise<Set<string> | 'all'> {
    if (this.isStaffAdmin(user)) return 'all';

    const rows = await this.db
      .sessions()
      .find({ batchId: batch._id, teacherIds: new ObjectId(user.id) }, { projection: { _id: 1 } })
      .toArray();

    return new Set(rows.map((r) => r._id.toHexString()));
  }

  // Who made each resource (a teacher or the Admin side).
  private async creatorsOf(resources: ClassResource[]): Promise<Creators> {
    const ids = [
      ...new Set(
        resources
          // Makers and the people who commented (their pictures are shown).
          .flatMap((r) => [r.createdBy, ...(r.comments ?? []).map((c) => c.userId)])
          .filter((id): id is string => !!id && ObjectId.isValid(id)),
      ),
    ];

    const users = ids.length
      ? await this.db.users().find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }).toArray()
      : [];

    return new Map(
      users.map((u) => [
        u._id.toHexString(),
        {
          role: (u.role === 'teacher' ? 'teacher' : 'admin') as CreatorRole,
          name: u.fullName,
          userRole: u.role,
          avatar: avatarOf(u),
        },
      ]),
    );
  }

  private accessOf(
    user: ClassSessionUser,
    mine: Set<string> | 'all',
    resource: ClassResource,
    creators: Creators,
  ): ResourceAccess {
    const role = creators.get(resource.createdBy ?? '')?.role ?? 'admin';

    return resourceAccess(user, mine, resource, role);
  }

  /* ----------------------------------------------------------- manage */

  async listForManage(user: ClassSessionUser, batchId: string) {
    const batch = await this.manageableBatch(user, batchId);

    // Videos that are still on their way get their state refreshed.
    const waiting = await this.db
      .resources()
      .find({ batchId: batch._id, type: 'mux', muxStatus: { $in: ['uploading', 'processing'] } })
      .limit(5)
      .toArray();

    for (const item of waiting) {
      try {
        await this.refreshMux(item);
      } catch {
        // Mux not reachable now: the old state stays.
      }
    }

    const mine = await this.myClasses(user, batch);

    const [all, sessions] = await Promise.all([
      this.db.resources().find({ batchId: batch._id }).sort({ createdAt: -1 }).toArray(),
      this.db.sessions().find({ batchId: batch._id }).sort({ order: 1 }).toArray(),
    ]);

    // What this person may see (drafts of others and other classes stay hidden).
    const creators = await this.creatorsOf(all);
    const resources = all.filter((r) => this.accessOf(user, mine, r, creators).see);

    const infos = await this.files.infoMap(
      resources.flatMap((r) => [r.fileId, r.instructionFileId]),
    );

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      // Only the classes he can add to.
      sessions: sessions
        .filter((s) => mine === 'all' || mine.has(s._id.toHexString()))
        .map((s) => ({ id: s._id.toHexString(), title: s.title })),
      scope: mine === 'all' ? 'all' : 'own',
      rows: resources.map((r) => this.shape(r, infos, { user, mine, creators })),
    };
  }

  private shape(
    resource: ClassResource,
    infos: Map<string, ClassFileInfo>,
    ctx: { user: ClassSessionUser; mine: Set<string> | 'all'; creators: Creators },
  ) {
    const { user } = ctx;
    const access = this.accessOf(user, ctx.mine, resource, ctx.creators);
    const maker = ctx.creators.get(resource.createdBy ?? '');
    const staff = this.isStaffAdmin(user);

    const origin: ManageExtra['origin'] =
      resource.createdBy === user.id ? 'me' : maker?.role === 'teacher' ? 'teacher' : 'admin';

    return this.toManage(resource, infos.get(resource.fileId?.toHexString() ?? '') ?? null, {
      canEdit: access.edit,
      canComment: access.comment,
      origin,
      creator: staff && maker ? { name: maker.name, role: maker.userRole } : null,
      // The note for the teachers of the class (a teacher only gets it where he may see the resource).
      instruction: resource.sessionId
        ? infos.get(resource.instructionFileId?.toHexString() ?? '') ?? null
        : null,
      // A teacher reads his own remarks and those of the Admin side.
      comments: (resource.comments ?? [])
        .filter((c) => staff || c.userId === user.id || c.role !== 'teacher')
        .map((c) => ({
          id: c.id,
          userId: c.userId,
          name: c.name,
          role: c.role,
          text: c.text,
          at: c.at,
          mine: c.userId === user.id,
          avatar: ctx.creators.get(c.userId)?.avatar ?? null,
        })),
    });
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
    if (type === 'file' || type === 'mux') return {};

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
    const mine = await this.myClasses(user, batch);

    if ((dto.type as string) === 'mux') {
      throw new BadRequestException('Videos are added with the video upload.');
    }

    // A teacher adds resources only to the classes he teaches.
    if (mine !== 'all' && !(dto.sessionId && mine.has(dto.sessionId))) {
      throw new ForbiddenException('You can add resources only to the classes you teach. Select your class.');
    }

    const presentation = this.presentationCheck(user, dto, dto.type, dto.sessionId);

    let instruction: ClassFile | null = null;

    if (dto.instructionFileId) {
      this.assertCanInstruct(user);

      if (!dto.sessionId) {
        throw new BadRequestException('Select the class first: instructions belong to one class.');
      }

      instruction = await this.files.check(dto.instructionFileId, {
        purpose: 'resource_instruction',
        batchId: batch._id,
      });
    }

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
      ...(instruction ? { instructionFileId: instruction._id } : {}),
      ...(presentation ? { isPresentation: true } : {}),
      ...this.audiencePart(dto.status ?? 'draft', dto.audience, presentation),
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
    if (instruction) await this.files.bind(instruction._id, { type: 'resource', id: doc._id });

    await this.audit.record({
      action: 'resource.created',
      ...this.audit.actor(user),
      targetType: 'resource',
      targetId: doc._id.toHexString(),
      targetLabel: `${doc.title} (${batch.code})`,
      meta: { type: doc.type, status: doc.status },
      ip,
    });

    const infos = await this.files.infoMap([doc.fileId, doc.instructionFileId]);

    return { resource: this.shape(doc, infos, { user, mine, creators: await this.creatorsOf([doc]) }) };
  }

  // Only Admin / Super Admin can mark the class presentation. It needs a
  // class and a link or a file; it is always for the teachers.
  private presentationCheck(
    user: ClassSessionUser,
    dto: { isPresentation?: boolean },
    type: ClassResource['type'],
    sessionId: string | null | undefined,
  ) {
    if (!dto.isPresentation) return false;

    if (!this.isStaffAdmin(user)) {
      throw new ForbiddenException('Only an Admin or Super Admin can set the class presentation.');
    }

    if (!sessionId) {
      throw new BadRequestException('Select the class: a presentation belongs to one class.');
    }

    if (type !== 'link' && type !== 'file') {
      throw new BadRequestException('A presentation is a link or a file.');
    }

    return true;
  }

  // "Who can see it" counts only for a published resource. A presentation is
  // always for the teachers.
  private audiencePart(
    status: 'draft' | 'published',
    audience: ResourceAudience | undefined,
    presentation: boolean,
  ): { audience?: ResourceAudience } {
    if (presentation) return { audience: 'teachers' };
    if (status === 'published' && audience) return { audience };

    return {};
  }

  private assertCanInstruct(user: ClassSessionUser) {
    if (!this.isStaffAdmin(user)) {
      throw new ForbiddenException('Only an Admin or Super Admin can add teacher instructions.');
    }
  }

  // A teacher does not even learn that a resource he may not see exists.
  private async findForManage(user: ClassSessionUser, id: string, edit = false) {
    const resource = await this.db
      .resources()
      .findOne({ _id: toObjectId(id, 'Resource') });

    if (!resource) throw new NotFoundException('Resource not found');

    const batch = await this.manageableBatch(user, resource.batchId.toHexString());
    const mine = await this.myClasses(user, batch);
    const creators = await this.creatorsOf([resource]);
    const access = this.accessOf(user, mine, resource, creators);

    if (!access.see) throw new NotFoundException('Resource not found');

    if (edit && !access.edit) {
      throw new ForbiddenException(
        'You cannot change this resource. Only the Admin side changes an Admin resource, and only its teacher changes a teacher resource.',
      );
    }

    return { resource, batch, mine, creators, access };
  }

  async update(
    user: ClassSessionUser,
    id: string,
    dto: UpdateResourceDto,
    ip: string,
  ) {
    const { resource, batch, mine } = await this.findForManage(user, id, true);
    const creators = await this.creatorsOf([resource]);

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
    if (resource.type !== 'file' && resource.type !== 'mux' && (dto.url !== undefined || dto.body !== undefined)) {
      Object.assign(
        set,
        this.contentFields(resource.type, {
          url: dto.url ?? (resource.type === 'link' ? resource.url : resource.videoId),
          body: dto.body ?? resource.body,
        }),
      );
    }

    if (dto.sessionId !== undefined) {
      // A teacher can move a resource only between his own classes.
      if (mine !== 'all' && !(dto.sessionId && mine.has(dto.sessionId))) {
        throw new ForbiddenException('A resource must stay in one of the classes you teach.');
      }

      if (dto.sessionId === null) unset.sessionId = '';
      else set.sessionId = await this.sessionOfBatch(batch, dto.sessionId);
    }

    // The note for the teachers of the class (Admin only).
    let newInstruction: ClassFile | null = null;
    let dropInstruction = false;

    if (dto.instructionFileId !== undefined) {
      this.assertCanInstruct(user);

      if (dto.instructionFileId === null) {
        dropInstruction = !!resource.instructionFileId;
        if (dropInstruction) unset.instructionFileId = '';
      } else if (!resource.instructionFileId?.equals(new ObjectId(dto.instructionFileId))) {
        newInstruction = await this.files.check(
          dto.instructionFileId,
          { purpose: 'resource_instruction', batchId: batch._id },
          { type: 'resource', id: resource._id },
        );
        set.instructionFileId = newInstruction._id;
        dropInstruction = !!resource.instructionFileId;
      }
    }

    const finalHasClass = 'sessionId' in unset ? false : !!(set.sessionId ?? resource.sessionId);
    const finalHasInstruction = !!newInstruction || (!!resource.instructionFileId && !('instructionFileId' in unset));

    if (finalHasInstruction && !finalHasClass) {
      throw new BadRequestException('Instructions belong to a class. Remove the instruction first, or keep a class selected.');
    }

    // The class presentation (Admin side only).
    const wasPresentation = !!resource.isPresentation;
    let isPresentation = wasPresentation;

    if (dto.isPresentation !== undefined) {
      isPresentation = dto.isPresentation;

      if (isPresentation) {
        this.presentationCheck(user, { isPresentation: true }, resource.type, finalHasClass ? 'x' : null);
      } else if (!this.isStaffAdmin(user)) {
        throw new ForbiddenException('Only an Admin or Super Admin can change the class presentation.');
      }

      if (isPresentation) set.isPresentation = true;
      else if (wasPresentation) unset.isPresentation = '';
    }

    if (isPresentation && !finalHasClass) {
      throw new BadRequestException('A presentation belongs to one class.');
    }

    // Who can see it counts only while it is published.
    const finalStatus = (set.status ?? resource.status) as 'draft' | 'published';

    if (isPresentation) set.audience = 'teachers';
    else if (dto.audience !== undefined && finalStatus === 'published') set.audience = dto.audience;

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

    if (newInstruction) await this.files.bind(newInstruction._id, { type: 'resource', id: resource._id });
    if (dropInstruction) await this.files.discard(resource.instructionFileId);

    const fresh = await this.db.resources().findOne({ _id: resource._id });
    const infos = await this.files.infoMap([fresh!.fileId, fresh!.instructionFileId]);

    return { resource: this.shape(fresh!, infos, { user, mine, creators: await this.creatorsOf([fresh!]) }) };
  }

  async remove(user: ClassSessionUser, id: string, ip: string) {
    const { resource, batch } = await this.findForManage(user, id, true);

    // Frees the stored video at Mux too (the free plan keeps only 10).
    let muxDeleted: boolean | undefined;

    if (resource.type === 'mux') {
      muxDeleted = await this.dropMuxAsset(resource);
    }

    await this.db.resources().deleteOne({ _id: resource._id });
    await this.files.discard(resource.fileId);
    await this.files.discard(resource.instructionFileId);

    await this.audit.record({
      action: 'resource.deleted',
      ...this.audit.actor(user),
      targetType: 'resource',
      targetId: resource._id.toHexString(),
      targetLabel: `${resource.title} (${batch.code})`,
      meta: muxDeleted === undefined ? undefined : { muxDeleted },
      ip,
    });

    return { success: true, muxDeleted: muxDeleted ?? null };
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

    const visible = resources.filter((r) => studentCanOpenNow(r, now));
    const [infos, names] = await Promise.all([
      this.files.infoMap(visible.map((r) => r.fileId)),
      this.names.resourceNames(user),
    ]);

    return {
      serverNow: now,
      rows: visible
        .map((r) => ({
          id: r._id.toHexString(),
          slug: names.get(r._id.toHexString()) ?? null,
          title: r.title,
          description: r.description,
          type: r.type,
          sessionId: r.sessionId ? r.sessionId.toHexString() : null,
          // The video id is only sent from the watch endpoint.
          url: r.type === 'link' ? r.url ?? null : null,
          hasBody: r.type === 'note',
          duration: r.type === 'mux' ? r.muxDuration ?? null : null,
          file: infos.get(r.fileId?.toHexString() ?? '') ?? null,
        })),
    };
  }

  // `idOrName`: the id, or the name in the link (class-02).
  async studentWatch(user: ClassSessionUser, idOrName: string) {
    const id = await this.names.resourceId(user, idOrName);
    const resource = await this.db
      .resources()
      .findOne({ _id: toObjectId(id, 'Resource') });

    if (!resource || !studentMaySee(resource)) {
      throw new NotFoundException('Resource not found');
    }

    if (resource.releaseAt && resource.releaseAt.getTime() > Date.now()) {
      throw new NotFoundException('Resource not found');
    }

    await this.assertStudentAccess(user, resource.batchId);

    if (resource.type === 'mux' && (resource.muxStatus !== 'ready' || !resource.muxPlaybackId)) {
      throw new NotFoundException('Resource not found');
    }

    const [infos, names, batchNames] = await Promise.all([
      this.files.infoMap([resource.fileId]),
      this.names.resourceNames(user),
      this.names.batchNames(),
    ]);

    // A short lived token, made for this one request. Long enough for the
    // whole video, never longer than 6 hours.
    let mux: { playbackId: string; token: string; expiresAt: number; duration: number | null } | null = null;

    if (resource.type === 'mux') {
      if (!this.mux) throw new NotFoundException('Resource not found');

      const ttl = Math.min(6 * 3600, Math.max(1800, (resource.muxDuration ?? 0) * 2 + 900));
      const signed = this.mux.signPlayback(resource.muxPlaybackId!, ttl);

      mux = {
        playbackId: resource.muxPlaybackId!,
        token: signed.token,
        expiresAt: signed.expiresAt,
        duration: resource.muxDuration ?? null,
      };
    }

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
        slug: names.get(id) ?? null,
        batchSlug: batchNames.get(resource.batchId.toHexString()) ?? null,
      },
      mux,
      // Shown on top of the video so a leaked recording points back to the account.
      viewer: { name: user.fullName, studentId: user.studentId ?? user.email },
    };
  }

  /* --------------------------------------------------------- comments */

  // A teacher can write to the Admin about an Admin's resource; the Admin
  // side can answer. Students never see these.
  async addComment(user: ClassSessionUser, id: string, dto: ResourceCommentDto, ip: string) {
    const { resource, access } = await this.findForManage(user, id);

    if (!access.comment) {
      throw new ForbiddenException('You can comment on the published resources of the Admin.');
    }

    throttle(`resource-comment:${user.id}`, 30, 60 * 60 * 1000);

    const text = dto.text.trim();

    if (!text) throw new BadRequestException('Write the comment.');

    if ((resource.comments ?? []).length >= 100) {
      throw new BadRequestException('This resource has too many comments.');
    }

    const comment: ResourceComment = {
      id: new ObjectId().toHexString(),
      userId: user.id,
      name: user.fullName,
      role: user.role as ResourceComment['role'],
      text,
      at: new Date(),
    };

    await this.db.resources().updateOne(
      { _id: resource._id },
      { $set: { comments: [...(resource.comments ?? []), comment] } },
    );

    await this.audit.record({
      action: 'resource.commented',
      ...this.audit.actor(user),
      targetType: 'resource',
      targetId: resource._id.toHexString(),
      targetLabel: resource.title,
      ip,
    });

    return this.commentList(user, [...(resource.comments ?? []), comment]);
  }

  async removeComment(user: ClassSessionUser, id: string, commentId: string) {
    const { resource } = await this.findForManage(user, id);

    const own = (resource.comments ?? []).find((c) => c.id === commentId);

    if (!own) throw new NotFoundException('Comment not found');

    if (own.userId !== user.id && !this.isStaffAdmin(user)) {
      throw new ForbiddenException('You can delete only your own comment.');
    }

    const left = (resource.comments ?? []).filter((c) => c.id !== commentId);

    await this.db.resources().updateOne({ _id: resource._id }, { $set: { comments: left } });

    return this.commentList(user, left);
  }

  private async commentList(user: ClassSessionUser, list: ResourceComment[]) {
    const staff = this.isStaffAdmin(user);
    const shown = list.filter((c) => staff || c.userId === user.id || c.role !== 'teacher');
    const pictures = await avatarLookup(this.db, shown.map((c) => c.userId));

    return {
      comments: shown.map((c) => ({
        id: c.id,
        userId: c.userId,
        name: c.name,
        role: c.role,
        text: c.text,
        at: c.at,
        mine: c.userId === user.id,
        avatar: pictures.get(c.userId) ?? null,
      })),
    };
  }

  /* -------------------------------------------------------------- mux */

  private requireMux(): ClassMuxService {
    if (!this.mux) throw new BadRequestException('Video upload is not available.');

    return this.mux;
  }

  // Which settings of Mux are ready (for the page).
  muxStatus(user: ClassSessionUser) {
    if (!this.isStaffAdmin(user)) {
      return { canUpload: false, api: false, signing: false, domainLock: false, quality: 'basic' };
    }

    return { canUpload: true, ...(this.mux?.status() ?? { api: false, signing: false, domainLock: false, quality: 'basic' }) };
  }

  // Only Admin and Super Admin can upload videos.
  async createMuxUpload(
    user: ClassSessionUser,
    batchId: string,
    dto: CreateMuxUploadDto,
    origin: string | undefined,
    ip: string,
  ) {
    if (!this.isStaffAdmin(user)) {
      throw new ForbiddenException('Only an Admin or Super Admin can upload videos.');
    }

    const mux = this.requireMux();
    const batch = await this.manageableBatch(user, batchId);

    if (!origin || !CLASS_ALLOWED_ORIGINS.includes(origin)) {
      throw new BadRequestException('The upload must start from the class site.');
    }

    throttle(`mux-upload:${user.id}`, 20, 60 * 60 * 1000);

    mux.assertReady();

    const now = new Date();

    const doc = {
      courseId: batch.courseId,
      batchId: batch._id,
      title: dto.title.trim(),
      description: (dto.description ?? '').trim(),
      type: 'mux',
      muxStatus: 'uploading',
      ...this.audiencePart(dto.status ?? 'draft', dto.audience, false),
      status: dto.status ?? 'draft',
      createdBy: user.id,
      createdAt: now,
      updatedAt: now,
    } as ClassResource;

    if (dto.sessionId) doc.sessionId = await this.sessionOfBatch(batch, dto.sessionId);

    const releaseAt = parseDate(dto.releaseAt);
    if (releaseAt) doc.releaseAt = releaseAt;

    const upload = await mux.createUpload(origin);

    doc.muxUploadId = upload.id;

    const result = await this.db.resources().insertOne(doc);
    doc._id = result.insertedId;

    await this.audit.record({
      action: 'resource.created',
      ...this.audit.actor(user),
      targetType: 'resource',
      targetId: doc._id.toHexString(),
      targetLabel: `${doc.title} (${batch.code})`,
      meta: { type: 'mux', status: doc.status },
      ip,
    });

    // The one time upload address goes to the browser only now.
    return {
      resource: this.shape(doc, new Map(), { user, mine: 'all', creators: await this.creatorsOf([doc]) }),
      upload: { url: upload.url },
    };
  }

  // Asks Mux how far the video is and stores it.
  private async refreshMux(resource: ClassResource): Promise<ClassResource> {
    const mux = this.requireMux();

    if (resource.type !== 'mux' || resource.muxStatus === 'ready' || resource.muxStatus === 'errored') {
      return resource;
    }

    const set: Record<string, unknown> = {};

    let assetId = resource.muxAssetId;

    if (!assetId) {
      if (!resource.muxUploadId) {
        set.muxStatus = 'errored';
        set.muxError = 'The upload was not started.';
      } else {
        const upload = await mux.getUpload(resource.muxUploadId);

        if (upload.assetId) {
          assetId = upload.assetId;
          set.muxAssetId = assetId;
          set.muxStatus = 'processing';
        } else if (['errored', 'cancelled', 'timed_out'].includes(upload.status)) {
          set.muxStatus = 'errored';
          set.muxError =
            upload.error ||
            (upload.status === 'timed_out' ? 'The upload took too long.' : 'The upload failed.');
        }
      }
    }

    if (assetId) {
      const asset = await mux.getAsset(assetId);

      if (asset.status === 'ready' && asset.signedPlaybackId) {
        set.muxStatus = 'ready';
        set.muxPlaybackId = asset.signedPlaybackId;
        if (asset.duration !== null) set.muxDuration = asset.duration;
      } else if (asset.status === 'errored') {
        set.muxStatus = 'errored';
        set.muxError = asset.error || 'Mux could not process this video.';
      } else {
        set.muxStatus = 'processing';
      }
    }

    if (!Object.keys(set).length) return resource;

    set.updatedAt = new Date();

    await this.db.resources().updateOne({ _id: resource._id }, { $set: set });

    return { ...resource, ...set } as ClassResource;
  }

  // The page calls this while a video uploads / is prepared.
  async syncMux(user: ClassSessionUser, id: string) {
    const { resource, mine, creators } = await this.findForManage(user, id);

    if (resource.type !== 'mux') throw new BadRequestException('This is not a video.');

    const fresh = await this.refreshMux(resource);
    const infos = await this.files.infoMap([fresh.instructionFileId]);

    return { resource: this.shape(fresh, infos, { user, mine, creators }) };
  }

  // Staff watch a video before publishing (same token, shown as "preview").
  async previewMux(user: ClassSessionUser, id: string) {
    const { resource } = await this.findForManage(user, id);

    if (resource.type !== 'mux' || resource.muxStatus !== 'ready' || !resource.muxPlaybackId) {
      throw new BadRequestException('This video is not ready yet.');
    }

    const signed = this.requireMux().signPlayback(resource.muxPlaybackId, 2 * 3600);

    return {
      mux: { playbackId: resource.muxPlaybackId, token: signed.token, expiresAt: signed.expiresAt, duration: resource.muxDuration ?? null },
      viewer: { name: user.fullName, studentId: 'preview' },
    };
  }

  // Best effort. Returns whether the video is gone at Mux.
  private async dropMuxAsset(resource: ClassResource): Promise<boolean> {
    if (!this.mux || !this.mux.hasApi()) return false;

    try {
      let assetId = resource.muxAssetId;

      // Uploaded, but not looked at yet: find the video through the upload.
      if (!assetId && resource.muxUploadId) {
        assetId = (await this.mux.getUpload(resource.muxUploadId)).assetId ?? undefined;
      }

      if (assetId) await this.mux.deleteAsset(assetId);

      return true;
    } catch (error: any) {
      this.logger.warn(`Mux video of "${resource.title}" was not deleted: ${error?.message ?? error}`);

      return false;
    }
  }

  // Creates the domain lock (once). Admin / Super Admin only.
  async createDomainLock(user: ClassSessionUser, ip: string) {
    if (!this.isStaffAdmin(user)) {
      throw new ForbiddenException('Only an Admin or Super Admin can do this.');
    }

    const mux = this.requireMux();

    throttle(`mux-lock:${user.id}`, 5, 60 * 60 * 1000);

    const lock = await mux.createRestriction();

    await this.audit.record({
      action: 'resource.mux_domain_lock',
      ...this.audit.actor(user),
      targetType: 'resource',
      targetId: lock.id,
      targetLabel: `Mux domain lock: ${lock.domains.join(', ')}`,
      ip,
    });

    return lock;
  }
}