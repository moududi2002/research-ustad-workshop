// backend/src/class/services/class-performance.service.ts
//
// How a student is doing over time: results, attendance and a timeline of
// every marked exam and assignment (with the class average next to it).
// A student sees their own; a teacher / admin sees the students of the
// batches they manage. Nothing is stored: it is worked out from the same
// data as the gradebook and "my results".

import { Injectable, NotFoundException } from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassBatch } from '../types/class-academic.types';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import { assignmentScope } from '../utils/class-assignment-sections';
import { ClassAttendanceService } from './class-attendance.service';
import { ClassBatchAccessService } from './class-batch-access.service';
import { ClassResultsService } from './class-results.service';

const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (list: number[]) => (list.length ? round1(list.reduce((a, b) => a + b, 0) / list.length) : null);

// The class average is shown only when at least this many students are in it,
// so one student's marks cannot be read from it.
const MIN_CLASS_FOR_AVERAGE = 3;

export interface TimelineItem {
  kind: 'exam' | 'assignment';
  id: string;
  title: string;
  at: Date;
  earned: number;
  total: number;
  percent: number;
  classAverage: number | null;
}

@Injectable()
export class ClassPerformanceService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly access: ClassBatchAccessService,
    private readonly results: ClassResultsService,
    private readonly attendance: ClassAttendanceService,
  ) {}

  private pct(earned: number, total: number) {
    return total ? round1((earned / total) * 100) : 0;
  }

  // Everything about one student in one batch. Access is checked by the caller.
  private async batchData(
    batch: ClassBatch,
    userId: ObjectId,
    attendance: { attended: number; total: number; percent: number | null },
    // Which assignments the reader may see.
    scope: Record<string, unknown> = {},
  ) {
    const [course, student, results, roster] = await Promise.all([
      this.db.courses().findOne({ _id: batch.courseId }),
      this.db.users().findOne({ _id: userId }, { projection: { fullName: 1, studentId: 1 } }),
      this.results.resultsOf(batch._id, userId, scope),
      this.access.enrolledStudents(batch._id),
    ]);

    const enrolled = new Set(roster.map((r) => r.userId.toHexString()));

    const [exams, assignments, attempts, subs] = await Promise.all([
      this.db.exams().find({ batchId: batch._id, status: 'published' }).toArray(),
      this.db.assignments().find({ batchId: batch._id, status: 'published', ...scope }).toArray(),
      this.db
        .examAttempts()
        .find({ batchId: batch._id, submittedAt: { $type: 'date' }, evaluation: { $ne: 'pending' } })
        .toArray(),
      this.db.submissions().find({ batchId: batch._id, marks: { $exists: true } }).toArray(),
    ]);

    const examPercents = new Map<string, number[]>();

    for (const a of attempts) {
      if (!enrolled.has(a.userId.toHexString())) continue;

      const exam = exams.find((e) => e._id.equals(a.examId));
      const total = a.totalMarks ?? exam?.totalMarks ?? 0;
      const key = a.examId.toHexString();

      examPercents.set(key, [...(examPercents.get(key) ?? []), this.pct(a.score ?? 0, total)]);
    }

    const assignPercents = new Map<string, number[]>();

    for (const s of subs) {
      if (!enrolled.has(s.userId.toHexString())) continue;

      const assignment = assignments.find((x) => x._id.equals(s.assignmentId));

      if (!assignment) continue;

      const key = s.assignmentId.toHexString();

      assignPercents.set(key, [
        ...(assignPercents.get(key) ?? []),
        this.pct(s.marks ?? 0, assignment.maxMarks),
      ]);
    }

    const average = (list?: number[]) =>
      list && list.length >= MIN_CLASS_FOR_AVERAGE ? mean(list) : null;

    const timeline: TimelineItem[] = [];

    for (const attempt of attempts.filter((a) => a.userId.equals(userId))) {
      const exam = exams.find((e) => e._id.equals(attempt.examId));

      if (!exam) continue;

      const total = attempt.totalMarks ?? exam.totalMarks;

      timeline.push({
        kind: 'exam',
        id: exam._id.toHexString(),
        title: exam.title,
        at: attempt.submittedAt as Date,
        earned: attempt.score ?? 0,
        total,
        percent: this.pct(attempt.score ?? 0, total),
        classAverage: average(examPercents.get(exam._id.toHexString())),
      });
    }

    for (const sub of subs.filter((s) => s.userId.equals(userId))) {
      const assignment = assignments.find((a) => a._id.equals(sub.assignmentId));

      if (!assignment) continue;

      timeline.push({
        kind: 'assignment',
        id: assignment._id.toHexString(),
        title: assignment.title,
        at: (sub.gradedAt ?? sub.submittedAt) as Date,
        earned: sub.marks ?? 0,
        total: assignment.maxMarks,
        percent: this.pct(sub.marks ?? 0, assignment.maxMarks),
        classAverage: average(assignPercents.get(assignment._id.toHexString())),
      });
    }

    timeline.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

    const waiting =
      results.exams.filter((e) => e.pending).length +
      results.assignments.filter((a) => a.status === 'waiting' || a.status === 'returned').length;

    const notDone =
      results.exams.filter((e) => e.score === null && !e.pending).length +
      results.assignments.filter((a) => a.status === 'not_submitted').length;

    return {
      student: {
        userId: userId.toHexString(),
        fullName: student?.fullName ?? 'Student',
        studentId: student?.studentId ?? null,
      },
      batch: {
        id: batch._id.toHexString(),
        code: batch.code,
        name: batch.name,
        status: batch.status,
        courseTitle: course?.title ?? '',
      },
      summary: results.summary,
      exams: results.exams,
      assignments: results.assignments,
      attendance,
      // Work still to be marked, and work that was never handed in.
      waitingCount: waiting,
      missingCount: notDone,
      timeline,
    };
  }

  // The student's own history, one block per batch.
  async mine(user: ClassSessionUser) {
    const userId = new ObjectId(user.id);

    const enrollments = await this.db
      .enrollments()
      .find({ userId, status: { $in: ['active', 'completed'] } })
      .toArray();

    const batches: Awaited<ReturnType<ClassPerformanceService['batchData']>>[] = [];

    for (const enrollment of enrollments) {
      const batch = await this.db.batches().findOne({ _id: enrollment.batchId });

      if (!batch) continue;

      // Same rule as everywhere else: an unpublished course is hidden.
      const course = await this.db.courses().findOne({ _id: batch.courseId, status: 'published' });

      if (!course) continue;

      const mine = await this.attendance.mine(user, batch._id);

      batches.push(await this.batchData(batch, userId, mine.summary));
    }

    return { batches };
  }

  // One student of a batch the user manages.
  async ofStudent(user: ClassSessionUser, batchId: string, studentUserId: string) {
    const batch = await this.access.manageableBatch(user, batchId);
    const userId = toObjectId(studentUserId, 'Student');

    const enrolled = await this.db.enrollments().findOne({
      batchId: batch._id,
      userId,
      status: { $in: ['active', 'completed'] },
    });

    if (!enrolled) throw new NotFoundException('This student is not in the batch.');

    const report = await this.attendance.report(user, batchId);
    const row = report.rows.find((r) => r.userId === studentUserId);

    return this.batchData(
      batch,
      userId,
      {
        attended: row?.attended ?? 0,
        total: row?.total ?? 0,
        percent: row?.percent ?? null,
      },
      assignmentScope(user),
    );
  }

  // The same data for a student's own batch (used by the result PDF).
  async mineInBatch(user: ClassSessionUser, batchId: ObjectId) {
    await this.access.studentEnrollment(user, batchId);

    const batch = await this.db.batches().findOne({ _id: batchId });

    if (!batch) throw new NotFoundException('Not found');

    const mine = await this.attendance.mine(user, batchId);

    return this.batchData(batch, new ObjectId(user.id), mine.summary);
  }
}

export type BatchPerformance = Awaited<ReturnType<ClassPerformanceService['mineInBatch']>>;