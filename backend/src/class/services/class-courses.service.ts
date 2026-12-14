// backend/src/class/services/class-courses.service.ts
//
// Courses and batches (a batch = one run of a course).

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
  CreateBatchDto,
  CreateCourseDto,
  UpdateBatchDto,
  UpdateCourseDto,
} from '../dto/class-academic.dto';
import {
  ClassBatch,
  ClassCourse,
} from '../types/class-academic.types';
import { ClassSessionUser } from '../types/class.types';
import {
  parseDate,
  slugify,
  toObjectId,
  uniqueIds,
} from '../utils/class-academic-helpers';
import { ClassAuditService } from './class-audit.service';

@Injectable()
export class ClassCoursesService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
  ) {}

  /* ----------------------------------------------------------- shape */

  toCourse(course: ClassCourse) {
    return {
      id: course._id.toHexString(),
      title: course.title,
      slug: course.slug,
      summary: course.summary,
      description: course.description,
      status: course.status,
      createdAt: course.createdAt,
      updatedAt: course.updatedAt,
    };
  }

  toBatch(batch: ClassBatch) {
    return {
      id: batch._id.toHexString(),
      courseId: batch.courseId.toHexString(),
      name: batch.name,
      code: batch.code,
      status: batch.status,
      startDate: batch.startDate ?? null,
      endDate: batch.endDate ?? null,
      capacity: batch.capacity ?? 0,
      autoEnroll: batch.autoEnroll === true,
      teacherIds: (batch.teacherIds ?? []).map((id) => id.toHexString()),
      createdAt: batch.createdAt,
    };
  }

  // Only active teacher accounts can be assigned.
  async assertTeachers(ids: ObjectId[]): Promise<void> {
    if (!ids.length) return;

    const count = await this.db.users().countDocuments({
      _id: { $in: ids },
      role: 'teacher',
      status: 'active',
    });

    if (count !== ids.length) {
      throw new BadRequestException(
        'Every selected teacher must be an active Teacher account.',
      );
    }
  }

  async findCourse(id: string): Promise<ClassCourse> {
    const course = await this.db
      .courses()
      .findOne({ _id: toObjectId(id, 'Course') });

    if (!course) throw new NotFoundException('Course not found');

    return course;
  }

  async findBatch(id: string): Promise<ClassBatch> {
    const batch = await this.db
      .batches()
      .findOne({ _id: toObjectId(id, 'Batch') });

    if (!batch) throw new NotFoundException('Batch not found');

    return batch;
  }

  private async uniqueSlug(title: string): Promise<string> {
    const base = slugify(title);

    for (let i = 0; i < 50; i += 1) {
      const slug = i === 0 ? base : `${base}-${i + 1}`;

      if (!(await this.db.courses().findOne({ slug }))) return slug;
    }

    return `${base}-${Date.now()}`;
  }

  /* --------------------------------------------------------- courses */

  async listCourses() {
    const [courses, batchCounts, studentCounts] = await Promise.all([
      this.db.courses().find({}).sort({ createdAt: -1 }).toArray(),
      this.db
        .batches()
        .aggregate<{ _id: ObjectId; count: number }>([
          { $group: { _id: '$courseId', count: { $sum: 1 } } },
        ])
        .toArray(),
      this.db
        .enrollments()
        .aggregate<{ _id: ObjectId; count: number }>([
          { $match: { status: { $in: ['active', 'completed'] } } },
          { $group: { _id: '$courseId', count: { $sum: 1 } } },
        ])
        .toArray(),
    ]);

    const batchMap = new Map(batchCounts.map((x) => [x._id.toHexString(), x.count]));
    const studentMap = new Map(studentCounts.map((x) => [x._id.toHexString(), x.count]));

    return {
      rows: courses.map((course) => ({
        ...this.toCourse(course),
        batchCount: batchMap.get(course._id.toHexString()) ?? 0,
        studentCount: studentMap.get(course._id.toHexString()) ?? 0,
      })),
    };
  }

  async createCourse(
    dto: CreateCourseDto,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const now = new Date();

    const doc = {
      title: dto.title.trim(),
      slug: await this.uniqueSlug(dto.title),
      summary: (dto.summary ?? '').trim(),
      description: (dto.description ?? '').trim(),
      status: dto.status ?? 'draft',
      createdBy: actor.id,
      createdAt: now,
      updatedAt: now,
    } as ClassCourse;

    const result = await this.db.courses().insertOne(doc);
    doc._id = result.insertedId;

    await this.audit.record({
      action: 'academic.course_created',
      ...this.audit.actor(actor),
      targetType: 'course',
      targetId: doc._id.toHexString(),
      targetLabel: doc.title,
      ip,
    });

    return { course: this.toCourse(doc) };
  }

  async updateCourse(
    id: string,
    dto: UpdateCourseDto,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const course = await this.findCourse(id);

    const set: Partial<ClassCourse> = { updatedAt: new Date() };

    if (dto.title !== undefined) set.title = dto.title.trim();
    if (dto.summary !== undefined) set.summary = dto.summary.trim();
    if (dto.description !== undefined) set.description = dto.description.trim();
    if (dto.status !== undefined) set.status = dto.status;

    await this.db.courses().updateOne({ _id: course._id }, { $set: set });

    await this.audit.record({
      action: 'academic.course_updated',
      ...this.audit.actor(actor),
      targetType: 'course',
      targetId: course._id.toHexString(),
      targetLabel: set.title ?? course.title,
      meta: dto.status ? { status: dto.status } : undefined,
      ip,
    });

    return { course: this.toCourse({ ...course, ...set } as ClassCourse) };
  }

  async deleteCourse(id: string, actor: ClassSessionUser, ip: string) {
    const course = await this.findCourse(id);

    const [batches, modules] = await Promise.all([
      this.db.batches().countDocuments({ courseId: course._id }),
      this.db.modules().countDocuments({ courseId: course._id }),
    ]);

    if (batches || modules) {
      throw new ConflictException(
        'This course still has batches or modules. Archive it instead, or remove them first.',
      );
    }

    await this.db.courses().deleteOne({ _id: course._id });

    await this.audit.record({
      action: 'academic.course_deleted',
      ...this.audit.actor(actor),
      targetType: 'course',
      targetId: course._id.toHexString(),
      targetLabel: course.title,
      ip,
    });

    return { success: true };
  }

  /* --------------------------------------------------------- batches */

  async listBatches(courseId?: string) {
    const filter: Record<string, any> = {};

    if (courseId) filter.courseId = toObjectId(courseId, 'Course');

    const batches = await this.db
      .batches()
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    const counts = await this.db
      .enrollments()
      .aggregate<{ _id: ObjectId; count: number }>([
        {
          $match: {
            batchId: { $in: batches.map((b) => b._id) },
            status: { $in: ['active', 'suspended', 'completed'] },
          },
        },
        { $group: { _id: '$batchId', count: { $sum: 1 } } },
      ])
      .toArray();

    const countMap = new Map(counts.map((x) => [x._id.toHexString(), x.count]));

    return {
      rows: batches.map((batch) => ({
        ...this.toBatch(batch),
        studentCount: countMap.get(batch._id.toHexString()) ?? 0,
      })),
    };
  }

  async createBatch(
    dto: CreateBatchDto,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const course = await this.findCourse(dto.courseId);

    const teacherIds = uniqueIds(dto.teacherIds);
    await this.assertTeachers(teacherIds);

    const startDate = parseDate(dto.startDate) ?? undefined;
    const endDate = parseDate(dto.endDate) ?? undefined;

    if (startDate && endDate && endDate < startDate) {
      throw new BadRequestException('End date cannot be before the start date.');
    }

    const now = new Date();

    const doc = {
      courseId: course._id,
      name: dto.name.trim(),
      code: dto.code.trim().toUpperCase(),
      status: dto.status ?? 'upcoming',
      startDate,
      endDate,
      capacity: dto.capacity ?? 0,
      autoEnroll: dto.autoEnroll === true,
      teacherIds,
      createdBy: actor.id,
      createdAt: now,
      updatedAt: now,
    } as ClassBatch;

    try {
      const result = await this.db.batches().insertOne(doc);
      doc._id = result.insertedId;
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('A batch with this code already exists.');
      }

      throw error;
    }

    await this.audit.record({
      action: 'academic.batch_created',
      ...this.audit.actor(actor),
      targetType: 'batch',
      targetId: doc._id.toHexString(),
      targetLabel: `${doc.code} (${course.title})`,
      ip,
    });

    return { batch: this.toBatch(doc) };
  }

  async updateBatch(
    id: string,
    dto: UpdateBatchDto,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const batch = await this.findBatch(id);

    const set: Record<string, any> = { updatedAt: new Date() };
    const unset: Record<string, ''> = {};

    if (dto.name !== undefined) set.name = dto.name.trim();
    if (dto.code !== undefined) set.code = dto.code.trim().toUpperCase();
    if (dto.status !== undefined) set.status = dto.status;
    if (dto.capacity !== undefined) set.capacity = dto.capacity;
    if (dto.autoEnroll !== undefined) set.autoEnroll = dto.autoEnroll;

    for (const key of ['startDate', 'endDate'] as const) {
      const value = parseDate(dto[key]);

      if (value === null) unset[key] = '';
      else if (value) set[key] = value;
    }

    const start = set.startDate ?? (unset.startDate !== undefined ? undefined : batch.startDate);
    const end = set.endDate ?? (unset.endDate !== undefined ? undefined : batch.endDate);

    if (start && end && end < start) {
      throw new BadRequestException('End date cannot be before the start date.');
    }

    if (dto.teacherIds !== undefined) {
      const teacherIds = uniqueIds(dto.teacherIds);
      await this.assertTeachers(teacherIds);
      set.teacherIds = teacherIds;
    }

    if (set.capacity && set.capacity > 0) {
      const enrolled = await this.db.enrollments().countDocuments({
        batchId: batch._id,
        status: { $in: ['active', 'suspended', 'completed'] },
      });

      if (set.capacity < enrolled) {
        throw new BadRequestException(
          `Capacity cannot be lower than the ${enrolled} students already enrolled.`,
        );
      }
    }

    try {
      await this.db.batches().updateOne(
        { _id: batch._id },
        Object.keys(unset).length ? { $set: set, $unset: unset } : { $set: set },
      );
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('A batch with this code already exists.');
      }

      throw error;
    }

    await this.audit.record({
      action: 'academic.batch_updated',
      ...this.audit.actor(actor),
      targetType: 'batch',
      targetId: batch._id.toHexString(),
      targetLabel: set.code ?? batch.code,
      ip,
    });

    const fresh = await this.findBatch(id);

    return { batch: this.toBatch(fresh) };
  }

  async deleteBatch(id: string, actor: ClassSessionUser, ip: string) {
    const batch = await this.findBatch(id);

    const [students, sessions] = await Promise.all([
      this.db.enrollments().countDocuments({ batchId: batch._id }),
      this.db.sessions().countDocuments({ batchId: batch._id }),
    ]);

    if (students || sessions) {
      throw new ConflictException(
        'This batch still has students or classes. Mark it completed instead, or remove them first.',
      );
    }

    await this.db.batches().deleteOne({ _id: batch._id });

    await this.audit.record({
      action: 'academic.batch_deleted',
      ...this.audit.actor(actor),
      targetType: 'batch',
      targetId: batch._id.toHexString(),
      targetLabel: batch.code,
      ip,
    });

    return { success: true };
  }

  /* --------------------------------------------------------- teachers */

  async listTeachers() {
    const teachers = await this.db
      .users()
      .find(
        { role: 'teacher', status: 'active' },
        {
          projection: {
            fullName: 1,
            email: 1,
            avatarV: 1,
            photoUrl: 1,
          },
        },
      )
      .sort({ fullName: 1 })
      .toArray();

    return {
      rows: teachers.map((teacher) => ({
        id: teacher._id.toHexString(),
        fullName: teacher.fullName,
        email: teacher.email,
        avatar: avatarOf(teacher),

      })),
    };
  }
}