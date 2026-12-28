// backend/src/class/services/class-notifications.service.ts
//
// The notification bell. Nothing new is stored for each event: the list is
// built from what already exists (notices, resources, exams, assignments,
// grades, certificates, forum activity). The only stored data is "the last
// time this person looked", so unread = newer than that time.

import { Injectable } from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassSessionUser } from '../types/class.types';
import { ClassAssignment } from '../types/class-assess.types';
import { assignmentScope, isSectioned } from '../utils/class-assignment-sections';
import { ClassBatchAccessService } from './class-batch-access.service';
import { ClassLinkNamesService } from './class-link-names.service';

const WINDOW_DAYS = 30;
const MAX_ITEMS = 40;

export type NotificationType =
  | 'notice'
  | 'resource'
  | 'exam'
  | 'assignment'
  | 'graded'
  | 'certificate'
  | 'forum_reply'
  | 'forum_thread'
  | 'submission'
  | 'profile_request';

interface Item {
  // Stable key, so the page can use it as a React key.
  key: string;
  type: NotificationType;
  title: string;
  text: string;
  at: Date;
  href: string;
}

// Section by section work has its own page, simple work opens from the list.
const assignmentHref = (a: ClassAssignment) =>
  isSectioned(a)
    ? `/class/student/assignments/${a._id.toHexString()}`
    : `/class/student/courses/${a.batchId.toHexString()}/work?tab=assignments`;

const clip = (value: string, length = 90) =>
  value.length > length ? `${value.slice(0, length - 1)}…` : value;

@Injectable()
export class ClassNotificationsService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly access: ClassBatchAccessService,
    private readonly names: ClassLinkNamesService,
  ) {}

  private forumHref(role: ClassSessionUser['role'], batchId: ObjectId, threadId: ObjectId) {
    const area = role === 'student' ? 'student' : role === 'teacher' ? 'teacher' : 'admin';

    return `/class/${area}/forum?batch=${batchId.toHexString()}&thread=${threadId.toHexString()}`;
  }

  /* ----------------------------------------------------------- state */

  private async seenAt(user: ClassSessionUser): Promise<Date> {
    const state = await this.db
      .notificationState()
      .findOne({ userId: user.id });

    if (state) return state.seenAt;

    // A new account starts with nothing unread from before it existed.
    const account = await this.db
      .users()
      .findOne({ _id: new ObjectId(user.id) }, { projection: { createdAt: 1 } });

    return account?.createdAt ?? new Date(0);
  }

  async markSeen(user: ClassSessionUser, upTo?: string) {
    const now = new Date();
    const given = upTo ? new Date(upTo) : now;

    // Never in the future, and never earlier than what was already seen.
    let next = Number.isNaN(given.getTime()) || given > now ? now : given;

    const current = await this.seenAt(user);

    if (current > next) next = current;

    await this.db
      .notificationState()
      .updateOne(
        { userId: user.id },
        { $set: { seenAt: next, updatedAt: now } },
        { upsert: true },
      );

    return { seenAt: next };
  }

  /* ------------------------------------------------------------ feed */

  async feed(user: ClassSessionUser) {
    const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000);

    const items =
      user.role === 'student'
        ? await this.forStudent(user, since)
        : await this.forStaff(user, since);

    items.push(...(await this.emailRequests(user, since)));

    const seen = await this.seenAt(user);

    const rows = items
      .filter((i) => i.at >= since && i.at <= new Date(Date.now() + 60_000))
      .sort((a, b) => b.at.getTime() - a.at.getTime())
      .slice(0, MAX_ITEMS)
      .map((i) => ({ ...i, unread: i.at > seen }));

    return {
      unread: rows.filter((r) => r.unread).length,
      rows: await this.names.namedLinks(user, rows),
    };
  }

  /* ------------------------------------------------ email change requests */

  // Admins (students.manage): new requests. Students: their request decided.
  private async emailRequests(user: ClassSessionUser, since: Date): Promise<Item[]> {
    if (user.role === 'student') {
      const rows = await this.db
        .emailRequests()
        .find({ userId: new ObjectId(user.id), status: { $in: ['approved', 'rejected'] }, decidedAt: { $gte: since } })
        .limit(5)
        .toArray();

      return rows.map((r) => ({
        key: `email-request:${r._id.toHexString()}:${r.status}`,
        type: 'profile_request' as const,
        title: r.status === 'approved' ? 'Email change approved' : 'Email change not approved',
        text: r.status === 'approved' ? `Confirm ${r.newEmail} with the code from your profile.` : clip(r.note || 'Open your profile for details.'),
        at: r.decidedAt!,
        href: '/class/student/profile',
      }));
    }

    const allowed = user.role === 'super_admin' || (user.role === 'admin' && user.permissions.includes('students.manage'));
    if (!allowed) return [];

    const rows = await this.db
      .emailRequests()
      .find({ status: 'pending', createdAt: { $gte: since } })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    return rows.map((r) => ({
      key: `email-request:${r._id.toHexString()}`,
      type: 'profile_request' as const,
      title: `${r.fullName} asks to change the email`,
      text: `${r.currentEmail} → ${r.newEmail}`,
      at: r.createdAt,
      href: '/class/admin/profile-requests',
    }));
  }

  /* --------------------------------------------------------- student */

  private async forStudent(user: ClassSessionUser, since: Date): Promise<Item[]> {
    const me = new ObjectId(user.id);

    const enrollments = await this.db
      .enrollments()
      .find({ userId: me, status: { $in: ['active', 'completed'] } })
      .toArray();

    const batches = await this.db
      .batches()
      .find({ _id: { $in: enrollments.map((e) => e.batchId) } })
      .toArray();

    const courses = await this.db
      .courses()
      .find({ _id: { $in: batches.map((b) => b.courseId) }, status: 'published' })
      .toArray();

    const okCourse = new Set(courses.map((c) => c._id.toHexString()));
    const visible = batches.filter((b) => okCourse.has(b.courseId.toHexString()));
    const ids = visible.map((b) => b._id);
    const code = new Map(visible.map((b) => [b._id.toHexString(), b.code]));
    const items: Item[] = [];
    const now = new Date();

    if (ids.length) {
      const notices = await this.db
        .notices()
        .find({ status: 'published', batchId: { $in: [...ids, null] } })
        .sort({ createdAt: -1 })
        .limit(60)
        .toArray();

      for (const n of notices) {
        const at = n.publishAt ?? n.createdAt;

        if (at > now) continue;

        items.push({
          key: `notice:${n._id.toHexString()}`,
          type: 'notice',
          title: n.title,
          text: n.batchId ? `Notice · ${code.get(n.batchId.toHexString()) ?? ''}` : 'Notice · all batches',
          at,
          href: '/class/student/notices',
        });
      }

      const resources = await this.db
        .resources()
        .find({ status: 'published', batchId: { $in: ids } })
        .sort({ createdAt: -1 })
        .limit(40)
        .toArray();

      for (const r of resources) {
        // Teachers-only resources (and the class presentation) are not for students.
        if ((r.audience ?? 'all') === 'teachers' || r.isPresentation) continue;

        const at = r.releaseAt ?? r.createdAt;

        if (at > now) continue;

        items.push({
          key: `resource:${r._id.toHexString()}`,
          type: 'resource',
          title: r.title,
          text: `New ${r.type === 'youtube' || r.type === 'mux' ? 'recording' : 'resource'} · ${code.get(r.batchId.toHexString()) ?? ''}`,
          at,
          href: `/class/student/watch/${r._id.toHexString()}`,
        });
      }

      const exams = await this.db
        .exams()
        .find({ status: 'published', batchId: { $in: ids } })
        .sort({ createdAt: -1 })
        .limit(30)
        .toArray();

      for (const e of exams) {
        items.push({
          key: `exam:${e._id.toHexString()}`,
          type: 'exam',
          title: e.title,
          text: `New exam · ${code.get(e.batchId.toHexString()) ?? ''}`,
          at: e.createdAt,
          href: `/class/student/exams/${e._id.toHexString()}`,
        });
      }

      const assignments = await this.db
        .assignments()
        .find({ status: 'published', batchId: { $in: ids } })
        .sort({ createdAt: -1 })
        .limit(30)
        .toArray();

      const title = new Map(assignments.map((a) => [a._id.toHexString(), a]));

      for (const a of assignments) {
        items.push({
          key: `assignment:${a._id.toHexString()}`,
          type: 'assignment',
          title: a.title,
          text: `New assignment · ${code.get(a.batchId.toHexString()) ?? ''}`,
          at: a.createdAt,
          href: assignmentHref(a),
        });
      }

      const graded = await this.db
        .submissions()
        .find({ userId: me, gradedAt: { $gte: since } })
        .sort({ gradedAt: -1 })
        .limit(30)
        .toArray();

      const missing = graded
        .map((s) => s.assignmentId)
        .filter((id) => !title.has(id.toHexString()));

      if (missing.length) {
        const more = await this.db.assignments().find({ _id: { $in: missing } }).toArray();

        for (const a of more) title.set(a._id.toHexString(), a);
      }

      for (const s of graded) {
        const assignment = title.get(s.assignmentId.toHexString());

        // A batch the student left should not leak titles.
        if (!assignment || !ids.some((id) => id.equals(s.batchId))) continue;

        items.push({
          key: `graded:${s._id.toHexString()}`,
          type: 'graded',
          title: assignment.title,
          text: s.cancelled
            ? 'Cancelled · AI-written answer'
            : `Graded · ${s.marks ?? 0} / ${assignment.maxMarks}`,
          at: s.gradedAt as Date,
          href: assignmentHref(assignment),
        });
      }

      // Work a teacher sent back for changes.
      const returned = await this.db
        .submissions()
        .find({ userId: me, returnedAt: { $gte: since } })
        .sort({ returnedAt: -1 })
        .limit(30)
        .toArray();

      if (returned.length) {
        const more = await this.db
          .assignments()
          .find({ _id: { $in: returned.map((s) => s.assignmentId) } })
          .toArray();

        for (const a of more) title.set(a._id.toHexString(), a);

        for (const s of returned) {
          const assignment = title.get(s.assignmentId.toHexString());

          if (!assignment || !ids.some((id) => id.equals(s.batchId))) continue;

          items.push({
            key: `returned:${s._id.toHexString()}:${(s.returnedAt as Date).getTime()}`,
            type: 'graded',
            title: assignment.title,
            text: 'Sent back for changes',
            at: s.returnedAt as Date,
            href: assignmentHref(assignment),
          });
        }
      }

      // Written exam answers that a teacher has now marked.
      const gradedAttempts = await this.db
        .examAttempts()
        .find({ userId: me, gradedAt: { $gte: since } })
        .sort({ gradedAt: -1 })
        .limit(20)
        .toArray();

      if (gradedAttempts.length) {
        const examDocs = await this.db
          .exams()
          .find({ _id: { $in: gradedAttempts.map((a) => a.examId) }, status: 'published' })
          .toArray();

        const examById = new Map(examDocs.map((e) => [e._id.toHexString(), e]));

        for (const a of gradedAttempts) {
          const exam = examById.get(a.examId.toHexString());

          if (!exam || !ids.some((id) => id.equals(a.batchId))) continue;

          items.push({
            key: `examgraded:${a._id.toHexString()}`,
            type: 'graded',
            title: exam.title,
            text: `Exam result ready · ${a.score ?? 0} / ${a.totalMarks ?? exam.totalMarks}`,
            at: a.gradedAt as Date,
            href: `/class/student/exams/${exam._id.toHexString()}?result=1`,
          });
        }
      }
    }

    const certificates = await this.db
      .certificates()
      .find({ userId: me, status: 'issued' })
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray();

    for (const c of certificates) {
      items.push({
        key: `certificate:${c._id.toHexString()}`,
        type: 'certificate',
        title: 'Your certificate is ready',
        text: 'Open Certificates to view or download it',
        at: c.createdAt,
        href: '/class/student/certificates',
      });
    }

    items.push(...(await this.forumReplies(user, since, ids)));

    return items;
  }

  // Replies from other people in threads the student started or joined.
  private async forumReplies(
    user: ClassSessionUser,
    since: Date,
    batchIds: ObjectId[],
  ): Promise<Item[]> {
    if (!batchIds.length) return [];

    const mine = await this.db.forumThreads().find({ authorId: user.id }).limit(100).toArray();
    const joined = await this.db.forumPosts().find({ authorId: user.id }).limit(200).toArray();

    const threadIds = new Map<string, ObjectId>();

    for (const t of mine) threadIds.set(t._id.toHexString(), t._id);
    for (const p of joined) threadIds.set(p.threadId.toHexString(), p.threadId);

    if (!threadIds.size) return [];

    const posts = await this.db
      .forumPosts()
      .find({
        threadId: { $in: [...threadIds.values()] },
        authorId: { $ne: user.id },
        createdAt: { $gte: since },
      })
      .sort({ createdAt: -1 })
      .limit(40)
      .toArray();

    const threads = await this.db
      .forumThreads()
      .find({ _id: { $in: [...new Set(posts.map((p) => p.threadId.toHexString()))].map((id) => new ObjectId(id)) } })
      .toArray();

    const byId = new Map(threads.map((t) => [t._id.toHexString(), t]));
    const out: Item[] = [];

    for (const p of posts) {
      const thread = byId.get(p.threadId.toHexString());

      // Only batches the student is still in.
      if (!thread || !batchIds.some((id) => id.equals(thread.batchId))) continue;

      out.push({
        key: `reply:${p._id.toHexString()}`,
        type: 'forum_reply',
        title: `${p.authorName} replied`,
        text: clip(thread.title),
        at: p.createdAt,
        href: this.forumHref('student', thread.batchId, thread._id),
      });
    }

    return out;
  }

  /* ----------------------------------------------------------- staff */

  private async forStaff(user: ClassSessionUser, since: Date): Promise<Item[]> {
    const isAdmin = this.access.isStaffAdmin(user);
    let scope: Record<string, any> = {};

    if (!isAdmin) {
      const { rows } = await this.access.batchOptions(user);

      if (!rows.length) return [];

      scope = { batchId: { $in: rows.map((r) => new ObjectId(r.id)) } };
    }

    const items: Item[] = [];

    const threads = await this.db
      .forumThreads()
      .find({ ...scope, authorId: { $ne: user.id }, createdAt: { $gte: since } })
      .sort({ createdAt: -1 })
      .limit(25)
      .toArray();

    const posts = await this.db
      .forumPosts()
      .find({ ...scope, authorId: { $ne: user.id }, createdAt: { $gte: since } })
      .sort({ createdAt: -1 })
      .limit(25)
      .toArray();

    const known = new Map(threads.map((t) => [t._id.toHexString(), t]));
    const need = [...new Set(posts.map((p) => p.threadId.toHexString()))].filter((id) => !known.has(id));

    if (need.length) {
      const more = await this.db
        .forumThreads()
        .find({ _id: { $in: need.map((id) => new ObjectId(id)) } })
        .toArray();

      for (const t of more) known.set(t._id.toHexString(), t);
    }

    const batches = await this.db
      .batches()
      .find({
        _id: {
          $in: [
            ...new Set([...threads, ...posts].map((x) => x.batchId.toHexString())),
          ].map((id) => new ObjectId(id)),
        },
      })
      .toArray();

    const code = new Map(batches.map((b) => [b._id.toHexString(), b.code]));

    for (const t of threads) {
      items.push({
        key: `thread:${t._id.toHexString()}`,
        type: 'forum_thread',
        title: `${t.authorName} started a thread`,
        text: `${clip(t.title)} · ${code.get(t.batchId.toHexString()) ?? ''}`,
        at: t.createdAt,
        href: this.forumHref(user.role, t.batchId, t._id),
      });
    }

    for (const p of posts) {
      const thread = known.get(p.threadId.toHexString());

      if (!thread) continue;

      items.push({
        key: `reply:${p._id.toHexString()}`,
        type: 'forum_reply',
        title: `${p.authorName} replied`,
        text: `${clip(thread.title)} · ${code.get(p.batchId.toHexString()) ?? ''}`,
        at: p.createdAt,
        href: this.forumHref(user.role, thread.batchId, thread._id),
      });
    }

    // Work waiting for a grade. A teacher hears only about their own assignments.
    const own = isAdmin
      ? null
      : await this.db
          .assignments()
          .find({ ...scope, ...assignmentScope(user) }, { projection: { _id: 1 } })
          .toArray();

    const submissions = await this.db
      .submissions()
      .find({
        ...scope,
        ...(own ? { assignmentId: { $in: own.map((a) => a._id) } } : {}),
        submittedAt: { $gte: since },
        gradedAt: { $exists: false },
        returnedAt: { $exists: false },
      })
      .sort({ submittedAt: -1 })
      .limit(20)
      .toArray();

    if (submissions.length) {
      const assignments = await this.db
        .assignments()
        .find({ _id: { $in: submissions.map((s) => s.assignmentId) } })
        .toArray();

      const students = await this.db
        .users()
        .find({ _id: { $in: submissions.map((s) => s.userId) } }, { projection: { fullName: 1 } })
        .toArray();

      const title = new Map(assignments.map((a) => [a._id.toHexString(), a.title]));
      const name = new Map(students.map((s) => [s._id.toHexString(), s.fullName]));
      const area = user.role === 'teacher' ? 'teacher' : 'admin';

      for (const s of submissions) {
        items.push({
          key: `submission:${s._id.toHexString()}`,
          type: 'submission',
          title: `${name.get(s.userId.toHexString()) ?? 'A student'} submitted work`,
          text: `${clip(title.get(s.assignmentId.toHexString()) ?? 'Assignment')} · waiting for a grade`,
          at: s.submittedAt,
          href: `/class/${area}/assignments/${s.assignmentId.toHexString()}`,
        });
      }
    }

    return items;
  }
}