// backend/src/class/services/class-results.service.ts
//
// Gradebook for a batch (teacher / admin) and "my results" (student).

import { Injectable } from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassSessionUser } from '../types/class.types';
import { assignmentScope } from '../utils/class-assignment-sections';
import { gradeOf } from '../utils/class-grade-helpers';
import { ClassBatchAccessService } from './class-batch-access.service';
import { ClassExamsService } from './class-exams.service';

const round1 = (n: number) => Math.round(n * 10) / 10;

@Injectable()
export class ClassResultsService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly access: ClassBatchAccessService,
    private readonly exams: ClassExamsService,
  ) {}

  // One row per student: score per exam and per assignment plus the total.
  // A teacher sees only their own assignments here. `everything` keeps the full
  // figures for things that depend on the whole result (certificates).
  async gradebook(user: ClassSessionUser, batchId: string, everything = false) {
    const batch = await this.access.manageableBatch(user, batchId);

    const [exams, assignments, students] = await Promise.all([
      this.db.exams().find({ batchId: batch._id, status: 'published' }).sort({ createdAt: 1 }).toArray(),
      this.db
        .assignments()
        .find({
          batchId: batch._id,
          status: 'published',
          ...(everything ? {} : assignmentScope(user)),
        })
        .sort({ dueAt: 1 })
        .toArray(),
      this.access.enrolledStudents(batch._id),
    ]);

    // Time-over attempts count with what was saved.
    for (const exam of exams) await this.exams.finalizeExpired(exam);

    const [attempts, submissions] = await Promise.all([
      this.db.examAttempts().find({ batchId: batch._id, submittedAt: { $type: 'date' }, evaluation: { $ne: 'pending' } }).toArray(),
      this.db.submissions().find({ batchId: batch._id, marks: { $exists: true } }).toArray(),
    ]);

    const examScore = new Map(attempts.map((a) => [`${a.examId}:${a.userId}`, a.score ?? 0]));
    const subMarks = new Map(submissions.map((s) => [`${s.assignmentId}:${s.userId}`, s.marks as number]));

    const maxTotal =
      exams.reduce((sum, e) => sum + e.totalMarks, 0) +
      assignments.reduce((sum, a) => sum + a.maxMarks, 0);

    const rows = students.map((student) => {
      const examScores = exams.map((e) => examScore.get(`${e._id}:${student.userId}`) ?? null);
      const assignmentScores = assignments.map(
        (a) => subMarks.get(`${a._id}:${student.userId}`) ?? null,
      );

      const total = [...examScores, ...assignmentScores].reduce<number>(
        (sum, v) => sum + (v ?? 0),
        0,
      );

      return {
        userId: student.userId.toHexString(),
        fullName: student.fullName,
        studentId: student.studentId,
        avatar: student.avatar,
        examScores,
        assignmentScores,
        total,
        percent: maxTotal ? round1((total / maxTotal) * 100) : 0,
        // Letter grade over everything published (nothing published = no grade).
        grade: maxTotal ? gradeOf(round1((total / maxTotal) * 100)) : null,
      };
    });

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      maxTotal,
      exams: exams.map((e) => ({
        id: e._id.toHexString(),
        title: e.title,
        totalMarks: e.totalMarks,
      })),
      assignments: assignments.map((a) => ({
        id: a._id.toHexString(),
        title: a.title,
        maxMarks: a.maxMarks,
      })),
      rows,
    };
  }

  // Everything a student has earned in one batch.
  async myResults(user: ClassSessionUser, batchId: ObjectId) {
    await this.access.studentEnrollment(user, batchId);

    return this.resultsOf(batchId, new ObjectId(user.id));
  }

  // The same figures for any enrolled student (access is checked by the caller).
  // `scope` limits which assignments are shown (see assignmentScope).
  async resultsOf(batchId: ObjectId, userId: ObjectId, scope: Record<string, unknown> = {}) {
    const [exams, assignments] = await Promise.all([
      this.db.exams().find({ batchId, status: 'published' }).sort({ createdAt: 1 }).toArray(),
      this.db.assignments().find({ batchId, status: 'published', ...scope }).sort({ dueAt: 1 }).toArray(),
    ]);

    for (const exam of exams) await this.exams.finalizeExpired(exam);

    const [attempts, subs] = await Promise.all([
      this.db.examAttempts().find({ batchId, userId, submittedAt: { $type: 'date' } }).toArray(),
      this.db.submissions().find({ batchId, userId }).toArray(),
    ]);

    const attemptMap = new Map(attempts.map((a) => [a.examId.toHexString(), a]));
    const subMap = new Map(subs.map((s) => [s.assignmentId.toHexString(), s]));

    const examRows = exams.map((exam) => {
      const attempt = attemptMap.get(exam._id.toHexString());

      return {
        id: exam._id.toHexString(),
        title: exam.title,
        totalMarks: exam.totalMarks,
        // Written answers still waiting for a teacher: no score yet.
        pending: attempt?.evaluation === 'pending',
        score: attempt && attempt.evaluation !== 'pending' ? attempt.score ?? 0 : null,
        passed:
          attempt && attempt.evaluation !== 'pending' && exam.passMarks > 0
            ? (attempt.score ?? 0) >= exam.passMarks
            : null,
      };
    });

    const assignmentRows = assignments.map((a) => {
      const sub = subMap.get(a._id.toHexString());
      const graded = sub?.marks !== undefined && sub?.marks !== null;

      return {
        id: a._id.toHexString(),
        title: a.title,
        maxMarks: a.maxMarks,
        status: !sub
          ? 'not_submitted'
          : graded
            ? 'graded'
            : sub.returnedAt
              ? 'returned'
              : 'waiting',
        marks: graded ? (sub!.marks as number) : null,
        feedback: graded ? sub!.feedback ?? '' : '',
        cancelled: Boolean(sub?.cancelled),
      };
    });

    // Percent is over what is already graded, so waiting work does not hurt.
    const earned =
      examRows.reduce((s, r) => s + (r.score ?? 0), 0) +
      assignmentRows.reduce((s, r) => s + (r.marks ?? 0), 0);

    const possible =
      examRows.filter((r) => r.score !== null).reduce((s, r) => s + r.totalMarks, 0) +
      assignmentRows.filter((r) => r.marks !== null).reduce((s, r) => s + r.maxMarks, 0);

    const percent = possible ? round1((earned / possible) * 100) : null;

    return {
      exams: examRows,
      assignments: assignmentRows,
      summary: {
        earned,
        possible,
        percent,
        grade: gradeOf(percent),
      },
    };
  }
}