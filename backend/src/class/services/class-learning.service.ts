// backend/src/class/services/class-learning.service.ts
//
// What a student or teacher sees: my courses, my course content, my classes.

import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import { ClassCoursesService } from './class-courses.service';
import { ClassCurriculumService } from './class-curriculum.service';

@Injectable()
export class ClassLearningService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly courses: ClassCoursesService,
    private readonly curriculum: ClassCurriculumService,
  ) {}

  /* ---------------------------------------------------------- student */

  async myCourses(user: ClassSessionUser) {
    const enrollments = await this.db
      .enrollments()
      .find({ userId: new ObjectId(user.id), status: { $ne: 'dropped' } })
      .sort({ enrolledAt: -1 })
      .toArray();

    if (!enrollments.length) return { rows: [] };

    const [batches, courses, sessions] = await Promise.all([
      this.db
        .batches()
        .find({ _id: { $in: enrollments.map((row) => row.batchId) } })
        .toArray(),
      this.db
        .courses()
        .find({ _id: { $in: enrollments.map((row) => row.courseId) } })
        .toArray(),
      this.db
        .sessions()
        .aggregate<{ _id: { batchId: ObjectId; status: string }; count: number }>([
          {
            $match: {
              batchId: { $in: enrollments.map((row) => row.batchId) },
              status: { $ne: 'cancelled' },
            },
          },
          { $group: { _id: { batchId: '$batchId', status: '$status' }, count: { $sum: 1 } } },
        ])
        .toArray(),
    ]);

    const batchMap = new Map(batches.map((x) => [x._id.toHexString(), x]));
    const courseMap = new Map(courses.map((x) => [x._id.toHexString(), x]));

    const rows = enrollments
      .map((row) => {
        const batch = batchMap.get(row.batchId.toHexString());
        const course = courseMap.get(row.courseId.toHexString());

        // Draft / archived courses are hidden from students.
        if (!batch || !course || course.status !== 'published') return null;

        const mine = sessions.filter((x) => x._id.batchId.equals(row.batchId));
        const total = mine.reduce((sum, x) => sum + x.count, 0);
        const done = mine
          .filter((x) => x._id.status === 'completed')
          .reduce((sum, x) => sum + x.count, 0);

        return {
          enrollmentId: row._id.toHexString(),
          status: row.status,
          course: {
            id: course._id.toHexString(),
            title: course.title,
            summary: course.summary,
          },
          batch: {
            id: batch._id.toHexString(),
            name: batch.name,
            code: batch.code,
            status: batch.status,
            startDate: batch.startDate ?? null,
            endDate: batch.endDate ?? null,
          },
          totalClasses: total,
          completedClasses: done,
        };
      })
      .filter(Boolean);

    return { rows };
  }

  async myBatch(user: ClassSessionUser, batchId: string) {
    const batchOid = toObjectId(batchId, 'Course');

    const enrollment = await this.db.enrollments().findOne({
      batchId: batchOid,
      userId: new ObjectId(user.id),
      status: { $ne: 'dropped' },
    });

    if (!enrollment) throw new NotFoundException('Course not found');

    if (enrollment.status === 'suspended') {
      throw new ForbiddenException(
        'Your access to this course is suspended. Please contact the Research Ustad team.',
      );
    }

    const data = await this.curriculum.batchCurriculum(batchId);

    if (data.course.status !== 'published') {
      throw new NotFoundException('Course not found');
    }

    return {
      ...data,
      enrollment: { status: enrollment.status },
      // Student view: teacher ids are not needed.
      modules: data.modules.map((module) => ({
        ...module,
        sessions: module.sessions.map(({ teacherIds, ...session }) => session),
      })),
    };
  }

  /* ---------------------------------------------------------- teacher */

  // Batches where I am a batch teacher or teach at least one class.
  async myTeaching(user: ClassSessionUser) {
    const me = new ObjectId(user.id);

    const [batchTeacher, sessions] = await Promise.all([
      this.db.batches().find({ teacherIds: me }).toArray(),
      this.db.sessions().find({ teacherIds: me }).sort({ startsAt: 1, order: 1 }).toArray(),
    ]);

    const batchIds = new Map<string, ObjectId>();

    for (const batch of batchTeacher) batchIds.set(batch._id.toHexString(), batch._id);
    for (const session of sessions) batchIds.set(session.batchId.toHexString(), session.batchId);

    if (!batchIds.size) return { rows: [], serverNow: new Date() };

    const [batches, modules] = await Promise.all([
      this.db.batches().find({ _id: { $in: Array.from(batchIds.values()) } }).toArray(),
      this.db
        .modules()
        .find({ _id: { $in: sessions.map((session) => session.moduleId) } })
        .toArray(),
    ]);

    const courses = await this.db
      .courses()
      .find({ _id: { $in: batches.map((batch) => batch.courseId) } })
      .toArray();

    const students = await this.db
      .enrollments()
      .aggregate<{ _id: ObjectId; count: number }>([
        {
          $match: {
            batchId: { $in: batches.map((batch) => batch._id) },
            status: { $in: ['active', 'completed'] },
          },
        },
        { $group: { _id: '$batchId', count: { $sum: 1 } } },
      ])
      .toArray();

    const courseMap = new Map(courses.map((x) => [x._id.toHexString(), x]));
    const moduleMap = new Map(modules.map((x) => [x._id.toHexString(), x]));
    const studentMap = new Map(students.map((x) => [x._id.toHexString(), x.count]));

    return {
      serverNow: new Date(),
      rows: batches.map((batch) => ({
        batch: {
          id: batch._id.toHexString(),
          name: batch.name,
          code: batch.code,
          status: batch.status,
        },
        course: {
          id: batch.courseId.toHexString(),
          title: courseMap.get(batch.courseId.toHexString())?.title ?? '—',
        },
        studentCount: studentMap.get(batch._id.toHexString()) ?? 0,
        classes: sessions
          .filter((session) => session.batchId.equals(batch._id))
          .map((session) => ({
            id: session._id.toHexString(),
            title: session.title,
            moduleTitle: moduleMap.get(session.moduleId.toHexString())?.title ?? '—',
            startsAt: session.startsAt ?? null,
            durationMinutes: session.durationMinutes ?? null,
            status: session.status,
            // Teachers can always join, but the link itself is never sent
            // here: the button asks for it when pressed.
            hasMeetingLink: Boolean(session.meetingUrl),
            meetingPasscode: session.meetingPasscode ?? null,
          })),
      })),
    };
  }
}