
// backend/src/class/services/class-schedule.service.ts
//
// Routine: time, duration and live-class link of each class, and what a
// student sees of it (the link only while the join window is open).

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { UpdateSessionScheduleDto } from '../dto/class-academic.dto';
import { ClassSessionUser } from '../types/class.types';
import { avatarOf } from '../utils/class-profile-helpers';
import { parseDate, toObjectId } from '../utils/class-academic-helpers';
import {
  JOIN_OPENS_BEFORE_MINUTES,
  joinWindow,
  normalizeHttpsUrl,
} from '../utils/class-schedule-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassCoursesService } from './class-courses.service';

@Injectable()
export class ClassScheduleService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly courses: ClassCoursesService,
  ) {}

  /* ------------------------------------------------------------ admin */

  async batchOptions() {
    const batches = await this.db
      .batches()
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    const courses = await this.db
      .courses()
      .find({ _id: { $in: batches.map((batch) => batch.courseId) } })
      .toArray();

    const title = new Map(courses.map((c) => [c._id.toHexString(), c.title]));

    return {
      rows: batches.map((batch) => ({
        id: batch._id.toHexString(),
        code: batch.code,
        name: batch.name,
        status: batch.status,
        courseTitle: title.get(batch.courseId.toHexString()) ?? '',
      })),
    };
  }

  async batchRoutine(batchId: string) {
    const batch = await this.courses.findBatch(batchId);

    const [sessions, modules] = await Promise.all([
      this.db.sessions().find({ batchId: batch._id }).toArray(),
      this.db.modules().find({ courseId: batch.courseId }).toArray(),
    ]);

    const teacherIds = new Set<string>();

    sessions.forEach((s) =>
      (s.teacherIds ?? []).forEach((id) => teacherIds.add(id.toHexString())),
    );

    const teachers = teacherIds.size
      ? await this.db
          .users()
          .find(
            {
              _id: {
                $in: Array.from(teacherIds).map((id) => new ObjectId(id)),
              },
            },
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
      teachers.map((t) => [t._id.toHexString(), t.fullName]),
    );

    const teacherUrl = new Map(
      teachers.map((t) => [t._id.toHexString(), t.profileUrl ?? null]),
    );

    const teacherAvatar = new Map(
      teachers.map((t) => [t._id.toHexString(), avatarOf(t)]),
    );

    const moduleInfo = new Map(
      modules.map((m) => [m._id.toHexString(), m]),
    );

    // Dated classes first (by time), then the ones without a time.
    const rows = sessions
      .sort((a, b) => {
        const x = a.startsAt?.getTime() ?? Number.MAX_SAFE_INTEGER;
        const y = b.startsAt?.getTime() ?? Number.MAX_SAFE_INTEGER;

        return x - y || a.order - b.order;
      })
      .map((session) => ({
        id: session._id.toHexString(),
        title: session.title,
        moduleTitle:
          moduleInfo.get(session.moduleId.toHexString())?.title ?? '—',
        startsAt: session.startsAt ?? null,
        durationMinutes: session.durationMinutes ?? null,
        status: session.status,
        meetingUrl: session.meetingUrl ?? null,
        meetingPasscode: session.meetingPasscode ?? null,

        teachers: (session.teacherIds ?? []).map(
          (id) => teacherName.get(id.toHexString()) ?? 'Teacher',
        ),

        // Same teachers with profile links and avatars.
        teacherLinks: (session.teacherIds ?? []).map((id) => ({
          id: id.toHexString(),
          fullName: teacherName.get(id.toHexString()) ?? 'Teacher',
          profileUrl: teacherUrl.get(id.toHexString()) ?? null,
          avatar: teacherAvatar.get(id.toHexString()) ?? null,
        })),
      }));

    return {
      batch: {
        id: batch._id.toHexString(),
        code: batch.code,
        name: batch.name,
      },
      rows,
      serverNow: new Date(),
    };
  }

  async updateSchedule(
    id: string,
    dto: UpdateSessionScheduleDto,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const session = await this.db
      .sessions()
      .findOne({ _id: toObjectId(id, 'Class') });

    if (!session) throw new NotFoundException('Class not found');

    const set: Record<string, any> = { updatedAt: new Date() };
    const unset: Record<string, ''> = {};

    const startsAt = parseDate(dto.startsAt);

    if (startsAt === null) unset.startsAt = '';
    else if (startsAt) set.startsAt = startsAt;

    if (dto.durationMinutes !== undefined) {
      set.durationMinutes = dto.durationMinutes;
    }

    if (dto.status !== undefined) {
      set.status = dto.status;
    }

    if (dto.meetingUrl !== undefined) {
      if (dto.meetingUrl === null || dto.meetingUrl.trim() === '') {
        unset.meetingUrl = '';
      } else {
        const url = normalizeHttpsUrl(dto.meetingUrl);

        if (!url) {
          throw new BadRequestException(
            'The class link must be a valid https:// link.',
          );
        }

        set.meetingUrl = url;
      }
    }

    if (dto.meetingPasscode !== undefined) {
      const code = (dto.meetingPasscode ?? '').trim();

      if (code) set.meetingPasscode = code;
      else unset.meetingPasscode = '';
    }

    await this.db.sessions().updateOne(
      { _id: session._id },
      Object.keys(unset).length
        ? { $set: set, $unset: unset }
        : { $set: set },
    );

    await this.audit.record({
      action: 'routine.updated',
      ...this.audit.actor(actor),
      targetType: 'class',
      targetId: session._id.toHexString(),
      targetLabel: session.title,

      // The link itself is not written to the log.
      meta: {
        time:
          startsAt === null
            ? 'cleared'
            : startsAt
              ? 'set'
              : undefined,
        link:
          'meetingUrl' in unset
            ? 'cleared'
            : set.meetingUrl
              ? 'set'
              : undefined,
        status: dto.status,
      },
      ip,
    });

    return { success: true };
  }

  /* ---------------------------------------------------------- student */

  // All dated classes of the batches the student can open, with the join
  // link only while the window is open.
  async studentRoutine(user: ClassSessionUser) {
    const now = new Date();

    const enrollments = await this.db
      .enrollments()
      .find({
        userId: new ObjectId(user.id),
        status: { $in: ['active', 'completed'] },
      })
      .toArray();

    if (!enrollments.length) {
      return { rows: [], serverNow: now };
    }

    const [batches, courses] = await Promise.all([
      this.db
        .batches()
        .find({
          _id: { $in: enrollments.map((e) => e.batchId) },
        })
        .toArray(),

      this.db
        .courses()
        .find({
          _id: { $in: enrollments.map((e) => e.courseId) },
          status: 'published',
        })
        .toArray(),
    ]);

    const publishedCourse = new Map(
      courses.map((c) => [c._id.toHexString(), c]),
    );

    const openBatches = batches.filter((b) =>
      publishedCourse.has(b.courseId.toHexString()),
    );

    if (!openBatches.length) {
      return { rows: [], serverNow: now };
    }

    const sessions = await this.db
      .sessions()
      .find({
        batchId: { $in: openBatches.map((b) => b._id) },
        startsAt: { $type: 'date' } as any,
      })
      .sort({ startsAt: 1 })
      .limit(400)
      .toArray();

    const [modules, teachers] = await Promise.all([
      this.db
        .modules()
        .find({
          _id: { $in: sessions.map((s) => s.moduleId) },
        })
        .toArray(),

      this.db
        .users()
        .find(
          {
            _id: {
              $in: sessions.flatMap((s) => s.teacherIds ?? []),
            },
          },
          {
            projection: {
              fullName: 1,
              profileUrl: 1,
              avatarV: 1,
              photoUrl: 1,
            },
          },
        )
        .toArray(),
    ]);

    const moduleTitle = new Map(
      modules.map((m) => [m._id.toHexString(), m.title]),
    );

    const teacherName = new Map(
      teachers.map((t) => [t._id.toHexString(), t.fullName]),
    );

    const teacherUrl = new Map(
      teachers.map((t) => [t._id.toHexString(), t.profileUrl ?? null]),
    );

    const teacherAvatar = new Map(
      teachers.map((t) => [t._id.toHexString(), avatarOf(t)]),
    );

    const batchMap = new Map(
      openBatches.map((b) => [b._id.toHexString(), b]),
    );

    return {
      serverNow: now,
      joinOpensBeforeMinutes: JOIN_OPENS_BEFORE_MINUTES,

      rows: sessions
        .filter((s) => s.startsAt)
        .map((session) => {
          const batch = batchMap.get(session.batchId.toHexString())!;
          const window = joinWindow(session, now);

          return {
            id: session._id.toHexString(),
            title: session.title,
            moduleTitle:
              moduleTitle.get(session.moduleId.toHexString()) ?? '—',
            courseTitle:
              publishedCourse.get(batch.courseId.toHexString())?.title ?? '',
            batchId: batch._id.toHexString(),
            batchCode: batch.code,
            startsAt: session.startsAt!,
            durationMinutes: session.durationMinutes ?? null,
            status: session.status,

            teachers: (session.teacherIds ?? []).map(
              (id) => teacherName.get(id.toHexString()) ?? 'Teacher',
            ),

            // Same teachers with profile links and avatars.
            teacherLinks: (session.teacherIds ?? []).map((id) => ({
              id: id.toHexString(),
              fullName: teacherName.get(id.toHexString()) ?? 'Teacher',
              profileUrl: teacherUrl.get(id.toHexString()) ?? null,
              avatar: teacherAvatar.get(id.toHexString()) ?? null,
            })),

            // false = no link has been added yet
            hasLink: Boolean(session.meetingUrl),

            // The link itself is never sent here: the "Join class" button
            // asks for it (POST /class/learn/join/:id) only when pressed.
            join: {
              open: window.open && Boolean(session.meetingUrl),
              opensAt: window.opensAt,
              endsAt: window.endsAt,
              passcode: window.open
                ? session.meetingPasscode ?? null
                : null,
            },
          };
        }),
    };
  }

  /* ------------------------------------------------------------- join */

  /**
   * The live-class link, given only when the Join button is pressed:
   *   Admin / Super Admin : any class
   *   Teacher             : the classes he or she teaches
   *   Student             : enrolled, published course, join window open
   * Students and teachers never get the link in any list.
   */
  // Every class of every batch for Admin / Super Admin (Live classes page).
  // The link itself is not sent: it is asked for only when Join is pressed.
  async staffClasses() {
    const now = new Date();

    const sessions = await this.db
      .sessions()
      .find({ startsAt: { $type: 'date' } as any })
      .sort({ startsAt: 1 })
      .limit(1000)
      .toArray();

    const batchIds = Array.from(
      new Set(sessions.map((s) => s.batchId.toHexString())),
    ).map((id) => new ObjectId(id));

    const teacherIds = new Set<string>();
    sessions.forEach((s) =>
      (s.teacherIds ?? []).forEach((id) => teacherIds.add(id.toHexString())),
    );

    const [batches, modules, teachers] = await Promise.all([
      this.db.batches().find({ _id: { $in: batchIds } }).toArray(),
      this.db
        .modules()
        .find({ _id: { $in: sessions.map((s) => s.moduleId) } })
        .toArray(),
      teacherIds.size
        ? this.db
            .users()
            .find(
              {
                _id: {
                  $in: Array.from(teacherIds).map((id) => new ObjectId(id)),
                },
              },
              { projection: { fullName: 1, avatarV: 1, photoUrl: 1 } },
            )
            .toArray()
        : Promise.resolve([]),
    ]);

    const courses = await this.db
      .courses()
      .find({ _id: { $in: batches.map((b) => b.courseId) } })
      .toArray();

    const courseTitle = new Map(
      courses.map((c) => [c._id.toHexString(), c.title]),
    );
    const batchInfo = new Map(batches.map((b) => [b._id.toHexString(), b]));
    const moduleTitle = new Map(
      modules.map((m) => [m._id.toHexString(), m.title]),
    );
    const teacher = new Map(teachers.map((t) => [t._id.toHexString(), t]));

    const rows = sessions
      .filter((s) => batchInfo.has(s.batchId.toHexString()))
      .map((s) => {
        const batch = batchInfo.get(s.batchId.toHexString())!;

        return {
          id: s._id.toHexString(),
          title: s.title,
          moduleTitle: moduleTitle.get(s.moduleId.toHexString()) ?? '—',
          startsAt: s.startsAt ?? null,
          durationMinutes: s.durationMinutes ?? null,
          status: s.status,
          hasMeetingLink: Boolean(s.meetingUrl),
          meetingPasscode: s.meetingPasscode ?? null,
          batch: {
            id: batch._id.toHexString(),
            code: batch.code,
            name: batch.name,
            status: batch.status,
          },
          courseTitle: courseTitle.get(batch.courseId.toHexString()) ?? '',
          teachers: (s.teacherIds ?? []).map((id) => {
            const t = teacher.get(id.toHexString());

            return {
              id: id.toHexString(),
              fullName: t?.fullName ?? 'Teacher',
              avatar: t ? avatarOf(t) : null,
            };
          }),
        };
      });

    return { rows, serverNow: now };
  }

  async joinUrl(user: ClassSessionUser, sessionId: string) {
    const id = toObjectId(sessionId, 'class');
    const session = await this.db.sessions().findOne({ _id: id });

    if (!session || !session.meetingUrl) {
      throw new NotFoundException(
        'The class link has not been added yet.',
      );
    }

    const me = new ObjectId(user.id);

    if (user.role === 'admin' || user.role === 'super_admin') {
      return { url: session.meetingUrl };
    }

    if (user.role === 'teacher') {
      if (!(session.teacherIds ?? []).some((t) => t.equals(me))) {
        throw new ForbiddenException('You do not teach this class.');
      }

      return { url: session.meetingUrl };
    }

    const enrolled = await this.db.enrollments().findOne({
      userId: me,
      batchId: session.batchId,
      status: { $in: ['active', 'completed'] },
    });

    const batch = enrolled
      ? await this.db.batches().findOne({ _id: session.batchId })
      : null;

    const course = batch
      ? await this.db.courses().findOne({
          _id: batch.courseId,
          status: 'published',
        })
      : null;

    if (!course) {
      throw new ForbiddenException('You are not enrolled in this class.');
    }

    if (!joinWindow(session, new Date()).open) {
      throw new ForbiddenException('The class link is not open now.');
    }

    return { url: session.meetingUrl };
  }
}
