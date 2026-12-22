// backend/src/class/services/class-enrollments.service.ts
//
// Who is in which batch. Students come from the class accounts that were
// created from confirmed Batch-01 registrations (Student ID).

import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { avatarOf } from '../utils/class-profile-helpers';

import { ClassDatabaseService } from '../database/class-database.service';
import {
  ClassBatch,
  ClassEnrollment,
  EnrollmentSource,
  EnrollmentStatus,
} from '../types/class-academic.types';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import { escapeRegex } from '../utils/class-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassCoursesService } from './class-courses.service';

const COUNTED: EnrollmentStatus[] = ['active', 'suspended', 'completed'];

@Injectable()
export class ClassEnrollmentsService {
  private readonly logger = new Logger(ClassEnrollmentsService.name);

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly courses: ClassCoursesService,
  ) {}

  /* ------------------------------------------------------------- list */

  async list(query: {
    batchId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

    const filter: Record<string, any> = {};

    if (query.batchId) filter.batchId = toObjectId(query.batchId, 'Batch');

    if (
      query.status &&
      ['active', 'suspended', 'completed', 'dropped'].includes(query.status)
    ) {
      filter.status = query.status;
    }

    const search = String(query.search || '').trim().slice(0, 80);

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');

      const matches = await this.db
        .users()
        .find(
          {
            role: 'student',
            $or: [{ fullName: regex }, { email: regex }, { studentId: regex }],
          },
          { projection: { _id: 1 } },
        )
        .limit(1000)
        .toArray();

      filter.userId = { $in: matches.map((user) => user._id) };
    }

    const enrollments = this.db.enrollments();

    const [rows, total] = await Promise.all([
      enrollments
        .find(filter)
        .sort({ enrolledAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      enrollments.countDocuments(filter),
    ]);

    const [users, batches] = await Promise.all([
      this.db
        .users()
        .find(
          { _id: { $in: rows.map((row) => row.userId) } },
          {
            projection: {
              fullName: 1,
              email: 1,
              studentId: 1,
              avatarV: 1,
              photoUrl: 1,
            },
          },
        )
        .toArray(),
      this.db
        .batches()
        .find({ _id: { $in: rows.map((row) => row.batchId) } })
        .toArray(),
    ]);

    const userMap = new Map(users.map((user) => [user._id.toHexString(), user]));
    const batchMap = new Map(batches.map((batch) => [batch._id.toHexString(), batch]));

    return {
      page,
      pageSize: limit,
      total,
      rows: rows.map((row) => {
        const user = userMap.get(row.userId.toHexString());
        const batch = batchMap.get(row.batchId.toHexString());

        return {
          id: row._id.toHexString(),
          batchId: row.batchId.toHexString(),
          batchCode: batch?.code ?? '—',
          batchName: batch?.name ?? '—',
          userId: row.userId.toHexString(),
          studentId: user?.studentId ?? row.studentId ?? null,
          fullName: user?.fullName ?? 'Unknown student',
          email: user?.email ?? '',
          avatar: user ? avatarOf(user as any) : null,
          status: row.status,
          source: row.source,
          enrolledAt: row.enrolledAt,
        };
      }),
    };
  }

  // Students who are not yet in the batch (for the "add students" picker).
  async searchStudents(search: string, batchId?: string) {
    const term = String(search || '').trim().slice(0, 80);

    const filter: Record<string, any> = { role: 'student', status: 'active' };

    if (term) {
      const regex = new RegExp(escapeRegex(term), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { studentId: regex }];
    }

    if (batchId) {
      const enrolled = await this.db
        .enrollments()
        .find(
          { batchId: toObjectId(batchId, 'Batch'), status: { $ne: 'dropped' } },
          { projection: { userId: 1 } },
        )
        .toArray();

      if (enrolled.length) {
        filter._id = { $nin: enrolled.map((row) => row.userId) };
      }
    }

    const students = await this.db
      .users()
      .find(filter, { projection: { fullName: 1, email: 1, studentId: 1 } })
      .sort({ fullName: 1 })
      .limit(20)
      .toArray();

    return {
      rows: students.map((student) => ({
        id: student._id.toHexString(),
        fullName: student.fullName,
        email: student.email,
        studentId: student.studentId ?? null,
      })),
    };
  }

  /* ----------------------------------------------------------- enroll */

  private async seatsLeft(batch: ClassBatch): Promise<number> {
    if (!batch.capacity) return Number.MAX_SAFE_INTEGER;

    const used = await this.db.enrollments().countDocuments({
      batchId: batch._id,
      status: { $in: COUNTED },
    });

    return Math.max(0, batch.capacity - used);
  }

  /**
   * Adds students to a batch. Already enrolled students are skipped; a
   * dropped student is re-activated. Stops at the batch capacity.
   */
  private async enrollMany(
    batch: ClassBatch,
    userIds: ObjectId[],
    source: EnrollmentSource,
    enrolledBy?: string,
  ) {
    const students = await this.db
      .users()
      .find(
        { _id: { $in: userIds }, role: 'student', status: 'active' },
        { projection: { studentId: 1 } },
      )
      .toArray();

    const existing = await this.db
      .enrollments()
      .find({ batchId: batch._id, userId: { $in: students.map((s) => s._id) } })
      .toArray();

    const existingMap = new Map(existing.map((row) => [row.userId.toHexString(), row]));

    let seats = await this.seatsLeft(batch);
    let added = 0;
    let skipped = 0;
    let full = 0;
    const joined: ObjectId[] = [];
    const now = new Date();

    for (const student of students) {
      const current = existingMap.get(student._id.toHexString());

      if (current && current.status !== 'dropped') {
        skipped += 1;
        continue;
      }

      if (seats <= 0) {
        full += 1;
        continue;
      }

      try {
        if (current) {
          await this.db.enrollments().updateOne(
            { _id: current._id },
            { $set: { status: 'active', updatedAt: now } },
          );
        } else {
          await this.db.enrollments().insertOne({
            batchId: batch._id,
            courseId: batch.courseId,
            userId: student._id,
            studentId: student.studentId,
            status: 'active',
            source,
            enrolledBy,
            enrolledAt: now,
            updatedAt: now,
          } as ClassEnrollment);
        }

        seats -= 1;
        added += 1;
        joined.push(student._id);
      } catch (error: any) {
        // Duplicate key = someone else just added the same student.
        if (error?.code === 11000) skipped += 1;
        else throw error;
      }
    }

    // Back in the batch: an earlier removal no longer counts.
    if (joined.length) {
      await this.db.batches().updateOne(
        { _id: batch._id },
        { $pull: { removedStudents: { userId: { $in: joined } } } },
      );
    }

    return {
      added,
      skipped,
      full,
      notStudents: userIds.length - students.length,
    };
  }

  async enroll(
    batchId: string,
    userIds: string[],
    actor: ClassSessionUser,
    ip: string,
  ) {
    const batch = await this.courses.findBatch(batchId);

    if (!userIds.length) {
      throw new BadRequestException('Select at least one student.');
    }

    const result = await this.enrollMany(
      batch,
      Array.from(new Set(userIds)).map((id) => new ObjectId(id)),
      'manual',
      actor.id,
    );

    await this.audit.record({
      action: 'enrollment.added',
      ...this.audit.actor(actor),
      targetType: 'batch',
      targetId: batch._id.toHexString(),
      targetLabel: batch.code,
      meta: result,
      ip,
    });

    return result;
  }

  // Enrolls every active student account that is not in the batch yet.
  async syncAllStudents(batchId: string, actor: ClassSessionUser, ip: string) {
    const batch = await this.courses.findBatch(batchId);

    const students = await this.db
      .users()
      .find({ role: 'student', status: 'active' }, { projection: { _id: 1 } })
      .toArray();

    const result = await this.enrollMany(
      batch,
      students.map((student) => student._id),
      'sync',
      actor.id,
    );

    await this.audit.record({
      action: 'enrollment.synced',
      ...this.audit.actor(actor),
      targetType: 'batch',
      targetId: batch._id.toHexString(),
      targetLabel: batch.code,
      meta: result,
      ip,
    });

    return result;
  }

  // Program sync: adds people who registered for the batch's program.
  // Anyone who already has a row in the batch is left alone, including a
  // student an admin dropped on purpose, and so is a student an admin removed,
  // so the automatic sync never undoes a manual decision. Only when the
  // registration was deleted as well does a new registration count again.
  async enrollFromProgram(
    batch: ClassBatch,
    people: { userId: ObjectId; registeredAt: Date }[],
  ) {
    if (people.length === 0) {
      return { added: 0, skipped: 0, full: 0, notStudents: 0 };
    }

    const userIds = people.map((person) => person.userId);

    const rows = await this.db
      .enrollments()
      .find({ batchId: batch._id, userId: { $in: userIds } })
      .toArray();

    // Read after the rows: remove() saves the removal before it deletes the
    // row, so a removal happening right now is never missed.
    const current = await this.db
      .batches()
      .findOne({ _id: batch._id }, { projection: { removedStudents: 1 } });

    const removedAt = new Map(
      (current?.removedStudents ?? []).map((entry) => [
        entry.userId.toHexString(),
        entry.canRejoin ? entry.at.getTime() : Infinity,
      ]),
    );

    const has = new Set(rows.map((row) => row.userId.toHexString()));
    const fresh = people
      .filter(({ userId, registeredAt }) => {
        const id = userId.toHexString();
        const removed = removedAt.get(id);

        return (
          !has.has(id) &&
          (removed === undefined || new Date(registeredAt).getTime() > removed)
        );
      })
      .map((person) => person.userId);

    const result = await this.enrollMany(batch, fresh, 'program');

    return { ...result, skipped: result.skipped + (userIds.length - fresh.length) };
  }

  // Called after a student creates an account: join batches with auto-enroll.
  // Never throws; registration must not fail because of this.
  async autoEnrollNewStudent(userId: ObjectId): Promise<void> {
    try {
      const batches = await this.db
        .batches()
        .find({ autoEnroll: true, status: { $ne: 'completed' } })
        .toArray();

      for (const batch of batches) {
        await this.enrollMany(batch, [userId], 'auto');
      }
    } catch (error) {
      this.logger.warn(
        `Auto enrollment failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  /* ----------------------------------------------------- change / remove */

  private async find(id: string): Promise<ClassEnrollment> {
    const row = await this.db
      .enrollments()
      .findOne({ _id: toObjectId(id, 'Enrollment') });

    if (!row) throw new NotFoundException('Enrollment not found');

    return row;
  }

  async updateStatus(
    id: string,
    status: EnrollmentStatus,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const row = await this.find(id);

    // Re-activating needs a free seat.
    if (row.status === 'dropped' && status !== 'dropped') {
      const batch = await this.courses.findBatch(row.batchId.toHexString());

      if ((await this.seatsLeft(batch)) <= 0) {
        throw new BadRequestException('This batch is full.');
      }
    }

    await this.db
      .enrollments()
      .updateOne({ _id: row._id }, { $set: { status, updatedAt: new Date() } });

    await this.audit.record({
      action: 'enrollment.status_changed',
      ...this.audit.actor(actor),
      targetType: 'enrollment',
      targetId: row._id.toHexString(),
      targetLabel: row.studentId ?? row.userId.toHexString(),
      meta: { from: row.status, to: status },
      ip,
    });

    return { success: true };
  }

  private async rememberRemoval(
    batchId: ObjectId,
    userId: ObjectId,
    canRejoin: boolean,
  ) {
    const batches = this.db.batches();

    await batches.updateOne(
      { _id: batchId },
      { $pull: { removedStudents: { userId } } },
    );
    await batches.updateOne(
      { _id: batchId },
      { $push: { removedStudents: { userId, at: new Date(), canRejoin } } },
    );
  }

  // The registration was deleted: out of the batches of that program. Other
  // batches of the student are not touched.
  async removeForDeletedRegistration(
    batchIds: ObjectId[],
    userId: ObjectId,
  ): Promise<number> {
    let removed = 0;

    for (const batchId of batchIds) {
      await this.rememberRemoval(batchId, userId, true);

      const result = await this.db
        .enrollments()
        .deleteOne({ batchId, userId });

      removed += result.deletedCount;
    }

    return removed;
  }

  async remove(id: string, actor: ClassSessionUser, ip: string) {
    const row = await this.find(id);

    // Remember the removal first, so the program sync does not add the
    // student back.
    await this.rememberRemoval(row.batchId, row.userId, false);

    await this.db.enrollments().deleteOne({ _id: row._id });

    await this.audit.record({
      action: 'enrollment.removed',
      ...this.audit.actor(actor),
      targetType: 'enrollment',
      targetId: row._id.toHexString(),
      targetLabel: row.studentId ?? row.userId.toHexString(),
      ip,
    });

    return { success: true };
  }
}