// backend/src/class/services/class-reports.service.ts
//
// Reports and analytics for Admin / Super Admin (reports.view).
//
// Nothing new is stored: every number is worked out from what the earlier
// steps already keep (enrollments, attendance, exams, assignments,
// certificates). Attendance % and result % use exactly the same rules as the
// attendance report and the gradebook, so the figures always agree.

import { Injectable } from '@nestjs/common';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassSessionUser } from '../types/class.types';
import { assignmentScope } from '../utils/class-assignment-sections';
import { ClassAttendanceService } from './class-attendance.service';
import { ClassBatchAccessService } from './class-batch-access.service';
import { dhakaDate } from './class-certificates.service';
import { ClassResultsService } from './class-results.service';

// Below these a student is shown as "needs attention".
export const LOW_ATTENDANCE = 70;
export const LOW_RESULT = 40;

const round1 = (n: number) => Math.round(n * 10) / 10;

function mean(values: (number | null)[]): number | null {
  const real = values.filter((v): v is number => v !== null);

  return real.length ? round1(real.reduce((a, b) => a + b, 0) / real.length) : null;
}

// 0-39, 40-59, 60-79, 80-100. null (no data) is left out.
export function buckets(values: (number | null)[]) {
  const out = [
    { label: '0–39%', count: 0 },
    { label: '40–59%', count: 0 },
    { label: '60–79%', count: 0 },
    { label: '80–100%', count: 0 },
  ];

  for (const value of values) {
    if (value === null) continue;

    out[value < 40 ? 0 : value < 60 ? 1 : value < 80 ? 2 : 3].count += 1;
  }

  return out;
}

// The last `count` months (Bangladesh time) as YYYY-MM, oldest first.
export function lastMonths(count: number, now = new Date()): string[] {
  const [year, month] = dhakaDate(now).split('-').map(Number);
  const list: string[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const index = year * 12 + (month - 1) - i;

    list.push(`${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`);
  }

  return list;
}

@Injectable()
export class ClassReportsService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly access: ClassBatchAccessService,
    private readonly attendance: ClassAttendanceService,
    private readonly results: ClassResultsService,
  ) {}

  batches(user: ClassSessionUser) {
    return this.access.batchOptions(user);
  }

  /* ---------------------------------------------------- one batch, deep */

  async batch(user: ClassSessionUser, batchId: string) {
    const batch = await this.access.manageableBatch(user, batchId);

    // Same sources as the attendance report and the gradebook.
    const report = await this.attendance.report(user, batchId);
    const book = await this.results.gradebook(user, batchId);

    const [sessions, exams, assignments, attempts, allSubmissions, certs] = await Promise.all([
      this.db.sessions().find({ batchId: batch._id }).toArray(),
      this.db.exams().find({ batchId: batch._id, status: 'published' }).sort({ createdAt: 1 }).toArray(),
      this.db.assignments().find({ batchId: batch._id, status: 'published', ...assignmentScope(user) }).sort({ dueAt: 1 }).toArray(),
      this.db.examAttempts().find({ batchId: batch._id, submittedAt: { $type: 'date' }, evaluation: { $ne: 'pending' } }).toArray(),
      this.db.submissions().find({ batchId: batch._id }).toArray(),
      this.db.certificates().find({ batchId: batch._id }).toArray(),
    ]);

    // Only the work of the assignments this user may see.
    const submissions = allSubmissions.filter((s) => assignments.some((a) => a._id.equals(s.assignmentId)));

    const students = report.rows.length;
    const active = new Set(report.rows.map((r) => r.userId));
    const result = new Map(book.rows.map((r) => [r.userId, r]));
    const hasResults = book.maxTotal > 0;

    // Attendance of each class that was taken.
    const attendanceByClass = report.sessions.map((session, index) => {
      const statuses = report.rows.map((row) => row.statuses[index]);
      const count = (s: string) => statuses.filter((x) => x === s).length;
      const present = count('present');
      const late = count('late');
      const absent = count('absent');
      const counted = present + late + absent;

      return {
        id: session.id,
        title: session.title,
        startsAt: session.startsAt,
        present,
        late,
        absent,
        excused: count('excused'),
        percent: counted ? round1(((present + late) / counted) * 100) : null,
      };
    });

    // Exams: only students of this batch count.
    const examStats = exams.map((exam) => {
      const mine = attempts.filter(
        (a) => a.examId.equals(exam._id) && active.has(a.userId.toHexString()),
      );
      const scores = mine.map((a) => a.score ?? 0);

      return {
        id: exam._id.toHexString(),
        title: exam.title,
        totalMarks: exam.totalMarks,
        passMarks: exam.passMarks,
        attempted: mine.length,
        participation: students ? round1((mine.length / students) * 100) : null,
        average: scores.length ? round1(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
        highest: scores.length ? Math.max(...scores) : null,
        lowest: scores.length ? Math.min(...scores) : null,
        passRate:
          exam.passMarks > 0 && scores.length
            ? round1((scores.filter((s) => s >= exam.passMarks).length / scores.length) * 100)
            : null,
      };
    });

    const assignmentStats = assignments.map((assignment) => {
      const mine = submissions.filter(
        (s) => s.assignmentId.equals(assignment._id) && active.has(s.userId.toHexString()),
      );
      const graded = mine.filter((s) => s.marks !== undefined && s.marks !== null);
      const marks = graded.map((s) => s.marks as number);

      return {
        id: assignment._id.toHexString(),
        title: assignment.title,
        dueAt: assignment.dueAt,
        maxMarks: assignment.maxMarks,
        submitted: mine.length,
        late: mine.filter((s) => s.late).length,
        graded: graded.length,
        submitRate: students ? round1((mine.length / students) * 100) : null,
        average: marks.length ? round1(marks.reduce((a, b) => a + b, 0) / marks.length) : null,
      };
    });

    const examsTaken = new Map<string, number>();
    for (const a of attempts) {
      const key = a.userId.toHexString();
      examsTaken.set(key, (examsTaken.get(key) ?? 0) + 1);
    }

    const handedIn = new Map<string, number>();
    for (const s of submissions) {
      const key = s.userId.toHexString();
      handedIn.set(key, (handedIn.get(key) ?? 0) + 1);
    }

    // One line per student; the issued certificate wins over a revoked one.
    const certOf = new Map<string, string>();
    for (const c of [...certs].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())) {
      const key = c.userId.toHexString();

      if (certOf.get(key) !== 'issued') certOf.set(key, c.status);
    }

    const rows = report.rows.map((row) => {
      const res = result.get(row.userId);
      const resultPercent = hasResults ? res?.percent ?? 0 : null;
      const reasons: string[] = [];

      if (row.percent !== null && row.percent < LOW_ATTENDANCE) reasons.push('low_attendance');
      if (resultPercent !== null && resultPercent < LOW_RESULT) reasons.push('low_result');

      return {
        userId: row.userId,
        fullName: row.fullName,
        studentId: row.studentId ?? null,
        avatar: row.avatar ?? null,
        attendance: { attended: row.attended, total: row.total, percent: row.percent },
        resultPercent,
        examsTaken: Math.min(examsTaken.get(row.userId) ?? 0, exams.length),
        examsTotal: exams.length,
        assignmentsDone: Math.min(handedIn.get(row.userId) ?? 0, assignments.length),
        assignmentsTotal: assignments.length,
        certificate: (certOf.get(row.userId) as 'issued' | 'revoked' | undefined) ?? null,
        reasons,
      };
    });

    const attendancePercents = rows.map((r) => r.attendance.percent);
    const resultPercents = rows.map((r) => r.resultPercent);

    const top = [...rows]
      .filter((r) => r.resultPercent !== null)
      .sort((a, b) => (b.resultPercent as number) - (a.resultPercent as number))
      .slice(0, 5)
      .map((r) => ({ userId: r.userId, fullName: r.fullName, studentId: r.studentId, avatar: r.avatar, resultPercent: r.resultPercent }));

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name, status: batch.status },
      thresholds: { attendance: LOW_ATTENDANCE, result: LOW_RESULT },
      kpis: {
        students,
        classesTotal: sessions.filter((s) => s.status !== 'cancelled').length,
        classesTaken: report.sessions.length,
        averageAttendance: mean(attendancePercents),
        averageResult: mean(resultPercents),
        needAttention: rows.filter((r) => r.reasons.length).length,
        certificatesIssued: certs.filter((c) => c.status === 'issued').length,
        certificatesRevoked: certs.filter((c) => c.status === 'revoked').length,
      },
      attendanceByClass,
      attendanceBuckets: buckets(attendancePercents),
      resultBuckets: buckets(resultPercents),
      exams: examStats,
      assignments: assignmentStats,
      top,
      rows,
    };
  }

  /* -------------------------------------------------- everything, brief */

  async overview(user: ClassSessionUser) {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [users, courses, batches, enrollments, certificates, logins] = await Promise.all([
      this.db.users().find({}).toArray(),
      this.db.courses().find({}).toArray(),
      this.db.batches().find({}).sort({ createdAt: -1 }).toArray(),
      this.db.enrollments().find({}).toArray(),
      this.db.certificates().find({}).toArray(),
      this.db.auditLogs().find({ action: 'auth.login', actorRole: 'student', createdAt: { $gte: weekAgo } }).toArray(),
    ]);

    const courseTitle = new Map(courses.map((c) => [c._id.toHexString(), c.title]));

    // Per batch: the same functions as the deep report, so numbers match.
    const perBatch: Record<string, unknown>[] = [];

    for (const batch of batches) {
      const id = batch._id.toHexString();
      const report = await this.attendance.report(user, id);
      const book = await this.results.gradebook(user, id);
      const resultPercents = book.maxTotal > 0 ? book.rows.map((r) => r.percent) : [];
      const attendancePercents = report.rows.map((r) => r.percent);
      const certs = certificates.filter((c) => c.batchId.equals(batch._id));

      const attention = new Set<string>();
      for (const row of report.rows) {
        if (row.percent !== null && row.percent < LOW_ATTENDANCE) attention.add(row.userId);
      }
      if (book.maxTotal > 0) {
        for (const row of book.rows) if (row.percent < LOW_RESULT) attention.add(row.userId);
      }

      perBatch.push({
        id,
        code: batch.code,
        name: batch.name,
        courseTitle: courseTitle.get(batch.courseId.toHexString()) ?? '',
        status: batch.status,
        students: report.rows.length,
        classesTaken: report.sessions.length,
        averageAttendance: mean(attendancePercents),
        averageResult: mean(resultPercents),
        needAttention: attention.size,
        certificatesIssued: certs.filter((c) => c.status === 'issued').length,
      });
    }

    const months = lastMonths(6, now);
    const monthly = new Map(months.map((m) => [m, 0]));

    for (const e of enrollments) {
      const key = dhakaDate(e.enrolledAt).slice(0, 7);

      if (monthly.has(key)) monthly.set(key, (monthly.get(key) ?? 0) + 1);
    }

    const students = users.filter((u) => u.role === 'student');
    const countBy = <T,>(list: T[], pick: (item: T) => string) => {
      const out: Record<string, number> = {};
      for (const item of list) out[pick(item)] = (out[pick(item)] ?? 0) + 1;
      return out;
    };

    return {
      generatedAt: now,
      people: {
        students: students.filter((u) => u.status === 'active').length,
        studentsDisabled: students.filter((u) => u.status !== 'active').length,
        teachers: users.filter((u) => u.role === 'teacher' && u.status === 'active').length,
        admins: users.filter((u) => (u.role === 'admin' || u.role === 'super_admin') && u.status === 'active').length,
        // Students who logged in during the last 7 days.
        activeLastWeek: new Set(logins.map((l) => l.actorId)).size,
      },
      courses: {
        total: courses.length,
        published: courses.filter((c) => c.status === 'published').length,
      },
      batches: {
        total: batches.length,
        byStatus: countBy(batches, (b) => b.status),
      },
      enrollments: {
        total: enrollments.length,
        byStatus: countBy(enrollments, (e) => e.status),
      },
      certificates: {
        issued: certificates.filter((c) => c.status === 'issued').length,
        revoked: certificates.filter((c) => c.status === 'revoked').length,
        deliveryFailed: certificates.filter(
          (c) => c.status === 'issued' && (c.emailStatus === 'failed' || c.smsStatus === 'failed'),
        ).length,
      },
      enrollmentsByMonth: months.map((month) => ({ month, count: monthly.get(month) ?? 0 })),
      batchRows: perBatch,
    };
  }
}