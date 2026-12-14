// backend/src/class/services/class-batch-access.service.ts
//
// Who may manage a batch (admin: all, teacher: the batches they teach) and
// who may open its content as a student.

import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassBatch, ClassEnrollment, EnrollmentStatus } from '../types/class-academic.types';
import { ClassSessionUser } from '../types/class.types';
import { ClassCoursesService } from './class-courses.service';

import { avatarOf } from '../utils/class-profile-helpers';

@Injectable()
export class ClassBatchAccessService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly courses: ClassCoursesService,
  ) {}

  isStaffAdmin(user: ClassSessionUser) {
    return user.role === 'admin' || user.role === 'super_admin';
  }

  private async canManage(user: ClassSessionUser, batch: ClassBatch) {
    if (this.isStaffAdmin(user)) return true;
    if (user.role !== 'teacher') return false;

    const me = new ObjectId(user.id);

    if ((batch.teacherIds ?? []).some((id) => id.equals(me))) return true;

    return (
      (await this.db.sessions().countDocuments({ batchId: batch._id, teacherIds: me })) > 0
    );
  }

  async manageableBatch(user: ClassSessionUser, batchId: string) {
    const batch = await this.courses.findBatch(batchId);

    if (!(await this.canManage(user, batch))) {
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
          $or: [{ teacherIds: me }, { _id: { $in: sessions.map((s) => s.batchId) } }],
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

  // The student must be enrolled (with one of the statuses) in a batch of a
  // published course. Anything else looks like "not found".
  async studentEnrollment(
    user: ClassSessionUser,
    batchId: ObjectId,
    statuses: EnrollmentStatus[] = ['active', 'completed'],
  ): Promise<ClassEnrollment> {
    const enrollment = await this.db.enrollments().findOne({
      batchId,
      userId: new ObjectId(user.id),
      status: { $in: statuses },
    });

    if (!enrollment) throw new NotFoundException('Not found');

    const course = await this.db
      .courses()
      .findOne({ _id: enrollment.courseId, status: 'published' });

    if (!course) throw new NotFoundException('Not found');

    return enrollment;
  }

  // Students whose work counts in a batch.
  async enrolledStudents(batchId: ObjectId) {
    const enrollments = await this.db
      .enrollments()
      .find({ batchId, status: { $in: ['active', 'completed'] } })
      .toArray();

    const users = await this.db
      .users()
      .find(
        { _id: { $in: enrollments.map((e) => e.userId) } },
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
      .toArray();

    const map = new Map(users.map((u) => [u._id.toHexString(), u]));

    return enrollments
      .map((e) => {
        const user = map.get(e.userId.toHexString());

        return {
          userId: e.userId,
          fullName: user?.fullName ?? 'Unknown student',
          email: user?.email ?? '',
          studentId: user?.studentId ?? e.studentId ?? null,
          avatar: user ? avatarOf(user) : null,

        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }
}