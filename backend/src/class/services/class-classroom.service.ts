// backend/src/class/services/class-classroom.service.ts
//
// Classroom (slides of a course) — who may see, present and download what.
//
//   Admin / Super Admin : every class, presenting and the PDF.
//   Teacher             : sees the course only if he or she teaches one of
//                         its classes; opens and presents only those classes;
//                         never the PDF.
//   Student             : sees the course if enrolled in its batch; cannot
//                         open slides; gets the PDF once the class is over.

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ObjectId } from 'mongodb';

import {
  CLASSROOM_CLASS_MINUTES,
  CLASSROOM_COURSES,
  CLASSROOM_LOGIN_MARGIN_MINUTES,
  type ClassroomCourseConfig,
} from '../config/class-classroom.config';
import { classJwtSecret } from '../config/class.constants';
import { ClassDatabaseService } from '../database/class-database.service';
import { LiveStore } from '../classroom-live/live-store';
import { DEFAULT_DECK_SETTINGS, type DeckSettings } from '../classroom-live/schemas/live.types';
import { ClassFilesService } from './class-files.service';
import type { ClassBatch, ClassSessionDoc } from '../types/class-academic.types';
import type { ClassSessionUser } from '../types/class.types';

type Course = ClassroomCourseConfig;

export interface ClassroomClass {
  number: number;
  slug: string;
  label: string;
  sessionId: string | null;
  title: string | null;
  startsAt: string | null;
  endsAt: string | null;
  status: string | null;
  finished: boolean;
  teachers: string[];
  canOpen: boolean;
  canDownload: boolean;
  // Teachers only: the Admin's .md instruction for this class (Resources).
  instruction: { id: string; name: string; size: number } | null;
}

export interface ClassroomCourseView {
  key: string;
  title: string;
  subtitle: string;
  href: string;
  role: ClassSessionUser['role'];
  canPresent: boolean;
  batch: { id: string; code: string; name: string } | null;
  classes: ClassroomClass[];
  /** courses with deck settings only */
  deck?: DeckSettings;
}

const isStaff = (role: string) => role === 'admin' || role === 'super_admin';
const pad = (n: number) => String(n).padStart(2, '0');
const classSlug = (course: Course, i: number) => course.classSlugs?.[i] ?? `class-${pad(i + 1)}`;
const classLabel = (course: Course, i: number) => course.classLabels?.[i] ?? `Class ${pad(i + 1)}`;

// Calendar day in Dhaka (UTC+6) — "the class day".
const dhakaDay = (d: Date) => new Date(d.getTime() + 6 * 3600_000).toISOString().slice(0, 10);

@Injectable()
export class ClassClassroomService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly jwt: JwtService,
    private readonly files: ClassFilesService,
    private readonly live: LiveStore,
  ) {}

  /* ---------------------------------------------------------- data */

  private courseOf(key: string): Course {
    const course = CLASSROOM_COURSES.find((c) => c.key === key);
    if (!course) throw new NotFoundException('Course not found.');
    return course;
  }

  private async batchOf(course: Course): Promise<ClassBatch | null> {
    const code = process.env[course.batchCodeEnv]?.trim();
    if (code) return this.db.batches().findOne({ code });

    const [batch] = await this.db
      .batches()
      .find({ programKey: course.programKey })
      .sort({ createdAt: 1 })
      .limit(1)
      .toArray();
    return batch ?? null;
  }

  // Sessions of the batch in routine order; index 0 = class-01.
  private async sessionsOf(batch: ClassBatch): Promise<ClassSessionDoc[]> {
    const [modules, sessions] = await Promise.all([
      this.db.modules().find({ courseId: batch.courseId }).toArray(),
      this.db.sessions().find({ batchId: batch._id }).toArray(),
    ]);
    const moduleOrder = new Map(modules.map((m) => [m._id.toHexString(), m.order ?? 0]));
    const time = (s: ClassSessionDoc) => (s.startsAt ? new Date(s.startsAt).getTime() : Number.MAX_SAFE_INTEGER);

    return sessions.sort(
      (a, b) =>
        (moduleOrder.get(a.moduleId?.toHexString?.() ?? '') ?? 0) -
          (moduleOrder.get(b.moduleId?.toHexString?.() ?? '') ?? 0) ||
        (a.order ?? 0) - (b.order ?? 0) ||
        time(a) - time(b),
    );
  }

  /** When the class counts as over (null: no start time yet). */
  static endOf(session: ClassSessionDoc | undefined): Date | null {
    if (!session?.startsAt) return null;
    const minutes = Math.max(CLASSROOM_CLASS_MINUTES, Number(session.durationMinutes) || 0);
    return new Date(new Date(session.startsAt).getTime() + minutes * 60_000);
  }

  static isFinished(session: ClassSessionDoc | undefined, now = new Date()): boolean {
    if (!session) return false;
    if (session.status === 'completed') return true;
    if (session.status === 'cancelled') return false;
    const end = ClassClassroomService.endOf(session);
    return end !== null && now.getTime() >= end.getTime();
  }

  /* ------------------------------------------------- deck settings */

  private async deckOf(course: Course): Promise<DeckSettings | undefined> {
    if (!course.deckSettings) return undefined;
    const doc = await this.live.deckSettings.findOne({ courseKey: course.key });
    return {
      hiddenSlides: doc?.hiddenSlides ?? DEFAULT_DECK_SETTINGS.hiddenSlides,
      motion: doc?.motion ?? DEFAULT_DECK_SETTINGS.motion,
      slideTimer: doc?.slideTimer ?? DEFAULT_DECK_SETTINGS.slideTimer,
      studentPdf: doc?.studentPdf ?? DEFAULT_DECK_SETTINGS.studentPdf,
    };
  }

  /** Classroom Management: change the deck settings of a course. */
  async updateDeck(key: string, patch: Partial<DeckSettings>): Promise<DeckSettings> {
    const course = this.courseOf(key);
    if (!course.deckSettings) throw new BadRequestException('This course has no slide settings.');
    const $set: Partial<DeckSettings> = {};
    if (patch.hiddenSlides !== undefined) $set.hiddenSlides = [...new Set(patch.hiddenSlides)];
    if (patch.motion !== undefined) $set.motion = patch.motion;
    if (patch.slideTimer !== undefined) $set.slideTimer = patch.slideTimer;
    if (patch.studentPdf !== undefined) $set.studentPdf = patch.studentPdf;
    await this.live.deckSettings.updateOne({ courseKey: key }, { $set }, { upsert: true });
    return (await this.deckOf(course))!;
  }

  /* -------------------------------------------------------- access */

  async courseView(key: string, user: ClassSessionUser): Promise<ClassroomCourseView> {
    const course = this.courseOf(key);
    const batch = await this.batchOf(course);
    const me = new ObjectId(user.id);
    const staff = isStaff(user.role);

    const deck = await this.deckOf(course);

    if (!batch) {
      if (!staff) throw new NotFoundException('This course is not available yet.');
      return { ...this.emptyView(course, user), ...(deck ? { deck } : {}) };
    }

    const sessions = (await this.sessionsOf(batch)).slice(0, course.classCount);
    const teaches = (s?: ClassSessionDoc) => (s?.teacherIds ?? []).some((id) => id.equals(me));

    if (user.role === 'teacher' && !sessions.some(teaches)) {
      throw new ForbiddenException('You do not teach a class of this course.');
    }

    if (user.role === 'student') {
      const enrolled = await this.db.enrollments().countDocuments({
        batchId: batch._id,
        userId: me,
        status: { $in: ['active', 'completed'] },
      });
      if (!enrolled) throw new ForbiddenException('You are not enrolled in this course.');
    }

    const teacherIds = [...new Set(sessions.flatMap((s) => (s.teacherIds ?? []).map((id) => id.toHexString())))];
    const teachers = teacherIds.length
      ? await this.db
          .users()
          .find({ _id: { $in: teacherIds.map((id) => new ObjectId(id)) } }, { projection: { fullName: 1 } })
          .toArray()
      : [];
    const nameOf = new Map(teachers.map((t) => [t._id.toHexString(), t.fullName]));

    const now = new Date();
    const classes: ClassroomClass[] = Array.from({ length: course.classCount }, (_, i) => {
      const s = sessions[i];
      const finished = ClassClassroomService.isFinished(s, now);
      const end = ClassClassroomService.endOf(s);
      const canOpen = staff || (user.role === 'teacher' && teaches(s));
      const canDownload = staff || (user.role === 'student' && finished && (deck?.studentPdf ?? true));

      return {
        number: i + 1,
        slug: classSlug(course, i),
        label: classLabel(course, i),
        sessionId: s ? s._id.toHexString() : null,
        title: s?.title ?? null,
        startsAt: s?.startsAt ? new Date(s.startsAt).toISOString() : null,
        endsAt: s?.status === 'completed' ? null : end ? end.toISOString() : null,
        status: s?.status ?? null,
        finished,
        teachers: (s?.teacherIds ?? []).map((id) => nameOf.get(id.toHexString()) ?? '').filter(Boolean),
        canOpen,
        canDownload,
        instruction: null,
      };
    });

    // Teachers: the newest .md teacher instruction of each class they open.
    if (user.role === 'teacher') {
      await Promise.all(
        classes.map(async (c, i) => {
          if (c.canOpen && sessions[i]) c.instruction = await this.instructionOf(batch, sessions[i], user);
        }),
      );
    }

    return {
      key: course.key,
      title: course.title,
      subtitle: course.subtitle,
      href: course.href,
      role: user.role,
      canPresent: classes.some((c) => c.canOpen),
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      classes,
      ...(deck ? { deck } : {}),
    };
  }

  // The Admin's teacher instruction (.md) attached in Resources to this class.
  private async instructionOf(batch: ClassBatch, session: ClassSessionDoc, user: ClassSessionUser) {
    const resources = await this.db
      .resources()
      .find({ batchId: batch._id, sessionId: session._id, instructionFileId: { $exists: true } })
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();

    for (const r of resources) {
      const file = r.instructionFileId ? await this.db.files().findOne({ _id: r.instructionFileId }) : null;
      if (!file) continue;
      const isMd = file.ext === 'md' || /\.md$/i.test(file.originalName);
      if (!isMd) continue;
      if (!(await this.files.readableBy(user, file._id))) continue;
      return { id: file._id.toHexString(), name: file.originalName, size: file.size };
    }
    return null;
  }

  private emptyView(course: Course, user: ClassSessionUser): ClassroomCourseView {
    return {
      key: course.key,
      title: course.title,
      subtitle: course.subtitle,
      href: course.href,
      role: user.role,
      canPresent: true,
      batch: null,
      classes: Array.from({ length: course.classCount }, (_, i) => ({
        number: i + 1,
        slug: classSlug(course, i),
        label: classLabel(course, i),
        sessionId: null,
        title: null,
        startsAt: null,
        endsAt: null,
        status: null,
        finished: false,
        teachers: [],
        canOpen: true,
        canDownload: true,
        instruction: null,
      })),
    };
  }

  /** Courses for the "Classroom" menu page. */
  async courses(user: ClassSessionUser) {
    const out: { key: string; title: string; subtitle: string; href: string }[] = [];
    for (const course of CLASSROOM_COURSES) {
      try {
        await this.courseView(course.key, user);
        out.push({ key: course.key, title: course.title, subtitle: course.subtitle, href: course.href });
      } catch {
        // not visible for this user
      }
    }
    return out;
  }

  /** Classroom Management: every course / batch with live classes. */
  manageable() {
    return CLASSROOM_COURSES.map((c) => ({
      key: c.key,
      course: c.course,
      batch: c.batch,
      href: c.href,
      legacyLive: !!c.legacyLive,
    }));
  }

  /** For the classroom backend: which classes this user may present. */
  async authz(user: ClassSessionUser) {
    if (isStaff(user.role)) {
      return { role: user.role, userId: user.id, presentClasses: [1, 2, 3, 4, 5] };
    }
    if (user.role !== 'teacher') return { role: user.role, userId: user.id, presentClasses: [] };

    try {
      const view = await this.courseView('fc-batch01', user);
      return {
        role: user.role,
        userId: user.id,
        presentClasses: view.classes.filter((c) => c.canOpen).map((c) => c.number),
      };
    } catch {
      return { role: user.role, userId: user.id, presentClasses: [] };
    }
  }

  /* ---------------------------------------------- class-day login */

  /**
   * On the day of a class, keeps the login of its teacher and of admins
   * alive until the class is over (+ margin), so nobody is logged out in
   * the middle of a class. Other days nothing changes. Returns a new token
   * when the current one would expire too early, otherwise null.
   */
  async keepAlive(user: ClassSessionUser, currentToken: string): Promise<{ token: string; expiresAt: Date } | null> {
    if (!isStaff(user.role) && user.role !== 'teacher') return null;

    const me = new ObjectId(user.id);
    const now = new Date();
    const today = dhakaDay(now);

    // Classes of today in every classroom course (Batch-01, Batch-02, …).
    const ends: Date[] = [];
    for (const course of CLASSROOM_COURSES) {
      const batch = await this.batchOf(course);
      if (!batch) continue;
      ends.push(
        ...(await this.sessionsOf(batch))
          .slice(0, course.classCount)
          .filter((s) => s.startsAt && s.status !== 'cancelled' && s.status !== 'completed')
          .filter((s) => isStaff(user.role) || (s.teacherIds ?? []).some((id) => id.equals(me)))
          .filter((s) => dhakaDay(new Date(s.startsAt!)) === today)
          .map((s) => ClassClassroomService.endOf(s)!)
          .filter((end) => end.getTime() > now.getTime()),
      );
    }

    if (ends.length === 0) return null;

    const target = new Date(Math.max(...ends.map((e) => e.getTime())) + CLASSROOM_LOGIN_MARGIN_MINUTES * 60_000);

    const payload = this.jwt.decode(currentToken) as { exp?: number; sid?: string } | null;
    // Already long enough (1-minute tolerance: exp is in whole seconds).
    if (payload?.exp && payload.exp * 1000 >= target.getTime() - 60_000) return null;

    const doc = await this.db.users().findOne({ _id: me });
    if (!doc) return null;

    const seconds = Math.ceil((target.getTime() - now.getTime()) / 1000);
    const token = await this.jwt.signAsync(
      {
        sub: doc._id.toHexString(),
        typ: 'class',
        role: doc.role,
        tv: doc.tokenVersion,
        ...(payload?.sid ? { sid: payload.sid } : {}),
      },
      { secret: classJwtSecret(), expiresIn: seconds },
    );

    // The login-session row has a TTL index on expiresAt: keep it as long.
    if (payload?.sid && ObjectId.isValid(payload.sid)) {
      await this.db
        .loginSessions()
        .updateOne({ _id: new ObjectId(payload.sid), userId: me }, { $max: { expiresAt: target } });
    }

    return { token, expiresAt: target };
  }
}
