// backend/src/class/services/class-attendance.service.ts
//
// Attendance of every class. Teachers / Admins take it; students see only
// their own record.
//
// Counting rule: present + late = attended. Excused classes are left out.
// A class counts only after attendance was taken for it.

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { SaveAttendanceDto } from '../dto/class-engage.dto';
import { AttendanceStatus, ClassAttendance } from '../types/class-engage.types';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassBatchAccessService } from './class-batch-access.service';

// Attendance may be taken from a little before the class starts.
const EARLY_MS = 15 * 60 * 1000;

const round1 = (n: number) => Math.round(n * 10) / 10;

export function attendancePercent(statuses: (AttendanceStatus | null)[]) {
  const counted = statuses.filter((s): s is AttendanceStatus => s !== null && s !== 'excused');
  const attended = counted.filter((s) => s === 'present' || s === 'late').length;

  return {
    attended,
    total: counted.length,
    percent: counted.length ? round1((attended / counted.length) * 100) : null,
  };
}

@Injectable()
export class ClassAttendanceService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly access: ClassBatchAccessService,
  ) {}

  /* ------------------------------------------------------------ manage */

  // Every class of the batch with how attendance went.
  async sessions(user: ClassSessionUser, batchId: string) {
    const batch = await this.access.manageableBatch(user, batchId);

    const [sessions, modules, records, students] = await Promise.all([
      this.db.sessions().find({ batchId: batch._id }).toArray(),
      this.db.modules().find({ courseId: batch.courseId }).toArray(),
      this.db.attendance().find({ batchId: batch._id }).toArray(),
      this.access.enrolledStudents(batch._id),
    ]);

    const active = new Set(students.map((s) => s.userId.toHexString()));
    const moduleTitle = new Map(modules.map((m) => [m._id.toHexString(), m.title]));

    const bySession = new Map<string, ClassAttendance[]>();

    for (const record of records) {
      if (!active.has(record.userId.toHexString())) continue;

      const key = record.sessionId.toHexString();
      bySession.set(key, [...(bySession.get(key) ?? []), record]);
    }

    const rows = sessions
      .sort((a, b) => {
        if (!a.startsAt && !b.startsAt) return 0;
        if (!a.startsAt) return 1;
        if (!b.startsAt) return -1;
        return a.startsAt.getTime() - b.startsAt.getTime();
      })
      .map((session) => {
        const list = bySession.get(session._id.toHexString()) ?? [];
        const count = (status: AttendanceStatus) => list.filter((r) => r.status === status).length;

        return {
          id: session._id.toHexString(),
          title: session.title,
          moduleTitle: moduleTitle.get(session.moduleId.toHexString()) ?? '',
          startsAt: session.startsAt ?? null,
          status: session.status,
          taken: list.length > 0,
          present: count('present'),
          late: count('late'),
          absent: count('absent'),
          excused: count('excused'),
        };
      });

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      studentCount: students.length,
      rows,
    };
  }

  private async findSession(user: ClassSessionUser, id: string) {
    const session = await this.db.sessions().findOne({ _id: toObjectId(id, 'Class') });

    if (!session) throw new NotFoundException('Class not found');

    const batch = await this.access.manageableBatch(user, session.batchId.toHexString());

    return { session, batch };
  }

  // The class with every enrolled student and their mark (null = not marked).
  async sheet(user: ClassSessionUser, sessionId: string) {
    const { session } = await this.findSession(user, sessionId);

    const [students, records] = await Promise.all([
      this.access.enrolledStudents(session.batchId),
      this.db.attendance().find({ sessionId: session._id }).toArray(),
    ]);

    const byUser = new Map(records.map((r) => [r.userId.toHexString(), r]));

    return {
      session: {
        id: session._id.toHexString(),
        title: session.title,
        startsAt: session.startsAt ?? null,
        status: session.status,
      },
      rows: students.map((student) => ({
        userId: student.userId.toHexString(),
        fullName: student.fullName,
        studentId: student.studentId,
        avatar: student.avatar,
        status: byUser.get(student.userId.toHexString())?.status ?? null,
      })),
    };
  }

  async save(
    user: ClassSessionUser,
    sessionId: string,
    dto: SaveAttendanceDto,
    ip: string,
  ) {
    const { session, batch } = await this.findSession(user, sessionId);

    if (session.status === 'cancelled') {
      throw new BadRequestException('This class is cancelled.');
    }

    if (!session.startsAt) {
      throw new BadRequestException('Set the class time first (Routine menu).');
    }

    if (session.startsAt.getTime() - EARLY_MS > Date.now()) {
      throw new BadRequestException('This class has not started yet.');
    }

    const ids = dto.records.map((r) => r.userId);

    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('A student is listed twice.');
    }

    const students = await this.access.enrolledStudents(batch._id);
    const allowed = new Set(students.map((s) => s.userId.toHexString()));

    if (ids.some((id) => !allowed.has(id))) {
      throw new BadRequestException('Some students do not belong to this batch.');
    }

    const now = new Date();

    await this.db.attendance().bulkWrite(
      dto.records.map((record) => ({
        updateOne: {
          filter: { sessionId: session._id, userId: new ObjectId(record.userId) },
          update: {
            $set: {
              batchId: batch._id,
              status: record.status,
              markedBy: user.id,
              markedAt: now,
            },
          },
          upsert: true,
        },
      })),
      { ordered: false },
    );

    const count = (status: AttendanceStatus) =>
      dto.records.filter((r) => r.status === status).length;

    await this.audit.record({
      action: 'attendance.saved',
      ...this.audit.actor(user),
      targetType: 'attendance',
      targetId: session._id.toHexString(),
      targetLabel: `${session.title} (${batch.code})`,
      meta: {
        present: count('present'),
        late: count('late'),
        absent: count('absent'),
        excused: count('excused'),
      },
      ip,
    });

    return { success: true, saved: dto.records.length };
  }

  // Every student x every class that was taken.
  async report(user: ClassSessionUser, batchId: string) {
    const batch = await this.access.manageableBatch(user, batchId);

    const [students, records, sessions] = await Promise.all([
      this.access.enrolledStudents(batch._id),
      this.db.attendance().find({ batchId: batch._id }).toArray(),
      this.db.sessions().find({ batchId: batch._id }).toArray(),
    ]);

    const active = new Set(students.map((s) => s.userId.toHexString()));

    const takenIds = new Set(
      records.filter((r) => active.has(r.userId.toHexString())).map((r) => r.sessionId.toHexString()),
    );

    const taken = sessions
      .filter((s) => takenIds.has(s._id.toHexString()))
      .sort((a, b) => (a.startsAt?.getTime() ?? 0) - (b.startsAt?.getTime() ?? 0));

    const map = new Map(records.map((r) => [`${r.sessionId}:${r.userId}`, r.status]));

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      sessions: taken.map((s) => ({
        id: s._id.toHexString(),
        title: s.title,
        startsAt: s.startsAt ?? null,
      })),
      rows: students.map((student) => {
        const statuses = taken.map(
          (s) => map.get(`${s._id}:${student.userId}`) ?? null,
        );

        return {
          userId: student.userId.toHexString(),
          fullName: student.fullName,
          studentId: student.studentId,
          avatar: student.avatar,
          statuses,
          ...attendancePercent(statuses),
        };
      }),
    };
  }

  /* ---------------------------------------------------------- student */

  async mine(user: ClassSessionUser, batchId: ObjectId) {
    await this.access.studentEnrollment(user, batchId);

    const userId = new ObjectId(user.id);

    const [records, sessions] = await Promise.all([
      this.db.attendance().find({ batchId, userId }).toArray(),
      this.db.sessions().find({ batchId }).toArray(),
    ]);

    const byId = new Map(records.map((r) => [r.sessionId.toHexString(), r.status]));
    const takenIds = new Set(
      (await this.db.attendance().find({ batchId }).toArray()).map((r) => r.sessionId.toHexString()),
    );

    // Only classes where attendance was taken (and that are not cancelled).
    const rows = sessions
      .filter((s) => takenIds.has(s._id.toHexString()) && s.status !== 'cancelled')
      .sort((a, b) => (a.startsAt?.getTime() ?? 0) - (b.startsAt?.getTime() ?? 0))
      .map((s) => ({
        id: s._id.toHexString(),
        title: s.title,
        startsAt: s.startsAt ?? null,
        status: byId.get(s._id.toHexString()) ?? null,
      }));

    const count = (status: AttendanceStatus) => rows.filter((r) => r.status === status).length;

    return {
      rows,
      summary: {
        present: count('present'),
        late: count('late'),
        absent: count('absent'),
        excused: count('excused'),
        ...attendancePercent(rows.map((r) => r.status)),
      },
    };
  }
}