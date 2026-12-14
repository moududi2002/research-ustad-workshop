// backend/src/class/services/class-curriculum.service.ts
//
// Modules (the curriculum of a course) and class sessions (what is taught
// in a batch, inside a module).

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { avatarOf } from '../utils/class-profile-helpers';

import { ClassDatabaseService } from '../database/class-database.service';
import {
  CreateModuleDto,
  CreateSessionDto,
  UpdateModuleDto,
  UpdateSessionDto,
} from '../dto/class-academic.dto';
import {
  ClassModuleDoc,
  ClassSessionDoc,
} from '../types/class-academic.types';
import { ClassSessionUser } from '../types/class.types';
import {
  parseDate,
  toObjectId,
  uniqueIds,
} from '../utils/class-academic-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassCoursesService } from './class-courses.service';

@Injectable()
export class ClassCurriculumService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly courses: ClassCoursesService,
  ) {}

  toModule(module: ClassModuleDoc) {
    return {
      id: module._id.toHexString(),
      courseId: module.courseId.toHexString(),
      title: module.title,
      summary: module.summary,
      order: module.order,
    };
  }

  toSession(session: ClassSessionDoc) {
    return {
      id: session._id.toHexString(),
      moduleId: session.moduleId.toHexString(),
      batchId: session.batchId.toHexString(),
      title: session.title,
      summary: session.summary,
      order: session.order,
      startsAt: session.startsAt ?? null,
      durationMinutes: session.durationMinutes ?? null,
      teacherIds: (session.teacherIds ?? []).map((id) => id.toHexString()),
      status: session.status,
    };
  }

  /**
   * Modules of the batch's course, each with the batch's classes.
   * Used by the admin curriculum page and the student course view.
   */
  async batchCurriculum(batchId: string) {
    const batch = await this.courses.findBatch(batchId);
    const course = await this.courses.findCourse(batch.courseId.toHexString());

    const [modules, sessions] = await Promise.all([
      this.db
        .modules()
        .find({ courseId: course._id })
        .sort({ order: 1, _id: 1 })
        .toArray(),
      this.db
        .sessions()
        .find({ batchId: batch._id })
        .sort({ order: 1, _id: 1 })
        .toArray(),
    ]);

    const teacherIds = new Set<string>();

    for (const session of sessions) {
      for (const id of session.teacherIds ?? []) teacherIds.add(id.toHexString());
    }

    const teachers = teacherIds.size
      ? await this.db
          .users()
          .find(
            { _id: { $in: Array.from(teacherIds).map((id) => new ObjectId(id)) } },
            {
              projection: {
                fullName: 1,
                profileUrl: 1,
                avatarV: 1,
                photoUrl: 1,
              },
            },
          )
          .toArray()
      : [];

    const teacherName = new Map(
      teachers.map((teacher) => [teacher._id.toHexString(), teacher.fullName]),
    );
    const teacherLink = new Map(
      teachers.map((teacher) => [teacher._id.toHexString(), teacher.profileUrl ?? null]),
    );

    const teacherAvatar = new Map(
      teachers.map((teacher) => [
        teacher._id.toHexString(),
        avatarOf(teacher),
      ]),
    );

    return {
      course: this.courses.toCourse(course),
      batch: this.courses.toBatch(batch),
      modules: modules.map((module) => ({
        ...this.toModule(module),
        sessions: sessions
          .filter((session) => session.moduleId.equals(module._id))
          .map((session) => ({
            ...this.toSession(session),
            teachers: (session.teacherIds ?? []).map((id) => ({
              id: id.toHexString(),
              fullName: teacherName.get(id.toHexString()) ?? 'Teacher',
              profileUrl: teacherLink.get(id.toHexString()) ?? null,
              avatar: teacherAvatar.get(id.toHexString()) ?? null,
            })),
          })),
      })),
    };
  }

  /* ---------------------------------------------------------- modules */

  async createModule(
    courseId: string,
    dto: CreateModuleDto,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const course = await this.courses.findCourse(courseId);

    const last = await this.db
      .modules()
      .find({ courseId: course._id })
      .sort({ order: -1 })
      .limit(1)
      .toArray();

    const now = new Date();

    const doc = {
      courseId: course._id,
      title: dto.title.trim(),
      summary: (dto.summary ?? '').trim(),
      order: (last[0]?.order ?? 0) + 1,
      createdAt: now,
      updatedAt: now,
    } as ClassModuleDoc;

    const result = await this.db.modules().insertOne(doc);
    doc._id = result.insertedId;

    await this.audit.record({
      action: 'academic.module_created',
      ...this.audit.actor(actor),
      targetType: 'module',
      targetId: doc._id.toHexString(),
      targetLabel: `${doc.title} (${course.title})`,
      ip,
    });

    return { module: this.toModule(doc) };
  }

  private async findModule(id: string): Promise<ClassModuleDoc> {
    const module = await this.db
      .modules()
      .findOne({ _id: toObjectId(id, 'Module') });

    if (!module) throw new NotFoundException('Module not found');

    return module;
  }

  async updateModule(
    id: string,
    dto: UpdateModuleDto,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const module = await this.findModule(id);

    const set: Partial<ClassModuleDoc> = { updatedAt: new Date() };

    if (dto.title !== undefined) set.title = dto.title.trim();
    if (dto.summary !== undefined) set.summary = dto.summary.trim();

    await this.db.modules().updateOne({ _id: module._id }, { $set: set });

    await this.audit.record({
      action: 'academic.module_updated',
      ...this.audit.actor(actor),
      targetType: 'module',
      targetId: module._id.toHexString(),
      targetLabel: set.title ?? module.title,
      ip,
    });

    return { module: this.toModule({ ...module, ...set } as ClassModuleDoc) };
  }

  async deleteModule(id: string, actor: ClassSessionUser, ip: string) {
    const module = await this.findModule(id);

    if (await this.db.sessions().countDocuments({ moduleId: module._id })) {
      throw new ConflictException(
        'This module still has classes in one or more batches. Remove them first.',
      );
    }

    await this.db.modules().deleteOne({ _id: module._id });

    await this.audit.record({
      action: 'academic.module_deleted',
      ...this.audit.actor(actor),
      targetType: 'module',
      targetId: module._id.toHexString(),
      targetLabel: module.title,
      ip,
    });

    return { success: true };
  }

  async reorderModules(
    courseId: string,
    ids: string[],
    actor: ClassSessionUser,
    ip: string,
  ) {
    const course = await this.courses.findCourse(courseId);

    const current = await this.db
      .modules()
      .find({ courseId: course._id }, { projection: { _id: 1 } })
      .toArray();

    this.assertSameSet(
      current.map((x) => x._id.toHexString()),
      ids,
    );

    await this.db.modules().bulkWrite(
      ids.map((id, index) => ({
        updateOne: {
          filter: { _id: new ObjectId(id), courseId: course._id },
          update: { $set: { order: index + 1, updatedAt: new Date() } },
        },
      })),
    );

    await this.audit.record({
      action: 'academic.modules_reordered',
      ...this.audit.actor(actor),
      targetType: 'course',
      targetId: course._id.toHexString(),
      targetLabel: course.title,
      ip,
    });

    return { success: true };
  }

  // The posted list must be exactly the existing items, in any order.
  private assertSameSet(existing: string[], posted: string[]) {
    if (
      existing.length !== posted.length ||
      new Set(posted).size !== posted.length ||
      !posted.every((id) => existing.includes(id))
    ) {
      throw new BadRequestException(
        'The list is out of date. Refresh and try again.',
      );
    }
  }

  /* --------------------------------------------------------- sessions */

  private async findSession(id: string): Promise<ClassSessionDoc> {
    const session = await this.db
      .sessions()
      .findOne({ _id: toObjectId(id, 'Class') });

    if (!session) throw new NotFoundException('Class not found');

    return session;
  }

  private async assertModuleInCourse(moduleId: ObjectId, courseId: ObjectId) {
    const module = await this.db
      .modules()
      .findOne({ _id: moduleId, courseId });

    if (!module) {
      throw new BadRequestException(
        'The selected module does not belong to this course.',
      );
    }

    return module;
  }

  async createSession(
    batchId: string,
    dto: CreateSessionDto,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const batch = await this.courses.findBatch(batchId);
    const moduleId = new ObjectId(dto.moduleId);

    await this.assertModuleInCourse(moduleId, batch.courseId);

    const teacherIds = uniqueIds(dto.teacherIds);
    await this.courses.assertTeachers(teacherIds);

    const last = await this.db
      .sessions()
      .find({ batchId: batch._id, moduleId })
      .sort({ order: -1 })
      .limit(1)
      .toArray();

    const now = new Date();

    const doc = {
      courseId: batch.courseId,
      batchId: batch._id,
      moduleId,
      title: dto.title.trim(),
      summary: (dto.summary ?? '').trim(),
      order: (last[0]?.order ?? 0) + 1,
      startsAt: parseDate(dto.startsAt) ?? undefined,
      durationMinutes: dto.durationMinutes,
      teacherIds,
      status: 'scheduled',
      createdAt: now,
      updatedAt: now,
    } as ClassSessionDoc;

    const result = await this.db.sessions().insertOne(doc);
    doc._id = result.insertedId;

    await this.audit.record({
      action: 'academic.session_created',
      ...this.audit.actor(actor),
      targetType: 'class',
      targetId: doc._id.toHexString(),
      targetLabel: `${doc.title} (${batch.code})`,
      ip,
    });

    return { session: this.toSession(doc) };
  }

  async updateSession(
    id: string,
    dto: UpdateSessionDto,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const session = await this.findSession(id);

    const set: Record<string, any> = { updatedAt: new Date() };
    const unset: Record<string, ''> = {};

    if (dto.title !== undefined) set.title = dto.title.trim();
    if (dto.summary !== undefined) set.summary = dto.summary.trim();
    if (dto.status !== undefined) set.status = dto.status;
    if (dto.durationMinutes !== undefined) {
      set.durationMinutes = dto.durationMinutes;
    }

    const startsAt = parseDate(dto.startsAt);

    if (startsAt === null) unset.startsAt = '';
    else if (startsAt) set.startsAt = startsAt;

    if (dto.moduleId !== undefined) {
      const moduleId = new ObjectId(dto.moduleId);

      if (!moduleId.equals(session.moduleId)) {
        await this.assertModuleInCourse(moduleId, session.courseId);

        const last = await this.db
          .sessions()
          .find({ batchId: session.batchId, moduleId })
          .sort({ order: -1 })
          .limit(1)
          .toArray();

        set.moduleId = moduleId;
        set.order = (last[0]?.order ?? 0) + 1;
      }
    }

    if (dto.teacherIds !== undefined) {
      const teacherIds = uniqueIds(dto.teacherIds);
      await this.courses.assertTeachers(teacherIds);
      set.teacherIds = teacherIds;
    }

    await this.db.sessions().updateOne(
      { _id: session._id },
      Object.keys(unset).length ? { $set: set, $unset: unset } : { $set: set },
    );

    await this.audit.record({
      action: 'academic.session_updated',
      ...this.audit.actor(actor),
      targetType: 'class',
      targetId: session._id.toHexString(),
      targetLabel: set.title ?? session.title,
      meta: dto.status ? { status: dto.status } : undefined,
      ip,
    });

    const fresh = await this.findSession(id);

    return { session: this.toSession(fresh) };
  }

  async deleteSession(id: string, actor: ClassSessionUser, ip: string) {
    const session = await this.findSession(id);

    await this.db.sessions().deleteOne({ _id: session._id });

    await this.audit.record({
      action: 'academic.session_deleted',
      ...this.audit.actor(actor),
      targetType: 'class',
      targetId: session._id.toHexString(),
      targetLabel: session.title,
      ip,
    });

    return { success: true };
  }

  async reorderSessions(
    batchId: string,
    moduleId: string,
    ids: string[],
    actor: ClassSessionUser,
    ip: string,
  ) {
    const batch = await this.courses.findBatch(batchId);
    const moduleOid = toObjectId(moduleId, 'Module');

    const current = await this.db
      .sessions()
      .find({ batchId: batch._id, moduleId: moduleOid }, { projection: { _id: 1 } })
      .toArray();

    this.assertSameSet(
      current.map((x) => x._id.toHexString()),
      ids,
    );

    await this.db.sessions().bulkWrite(
      ids.map((id, index) => ({
        updateOne: {
          filter: { _id: new ObjectId(id), batchId: batch._id, moduleId: moduleOid },
          update: { $set: { order: index + 1, updatedAt: new Date() } },
        },
      })),
    );

    await this.audit.record({
      action: 'academic.sessions_reordered',
      ...this.audit.actor(actor),
      targetType: 'batch',
      targetId: batch._id.toHexString(),
      targetLabel: batch.code,
      ip,
    });

    return { success: true };
  }
}