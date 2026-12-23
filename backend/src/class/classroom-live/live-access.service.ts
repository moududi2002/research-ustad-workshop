// backend/src/class/classroom-live/live-access.service.ts
//
// Who may drive a live ice-breaker / activity (same rules as the old
// classroom-backend, now answered inside the LMS backend):
//   Admin / Super Admin : everything (Classroom Management + slides).
//   Teacher             : only the in-slide presenter actions, and only for
//                         the class(es) he or she teaches in that batch's
//                         routine.
//   Everyone else       : nothing (students only answer, without login).

import { Injectable } from '@nestjs/common';

import { CLASS_COOKIE } from '../config/class.constants';
import { readCookie } from '../gateways/class-realtime.gateway';
import { ClassAuthService } from '../services/class-auth.service';
import { ClassClassroomService } from '../services/class-classroom.service';
import type { ClassSessionUser } from '../types/class.types';
import { liveClassOf } from './live-registry';
import { LiveStore } from './live-store';

export type LiveKind = 'activities' | 'icebreaker';

// Presenter controls a teacher may use from inside the slides. Everything
// else (timer, close, end, reset, hide answers, lists) is admin only.
const TEACHER_ACTIONS: Record<LiveKind, Set<string>> = {
  activities: new Set(['admin', 'start', 'next', 'goto', 'reveal']),
  icebreaker: new Set(['admin', 'next']),
};

// Extra actions a teacher gets when the admin allows it for that activity.
const TEACHER_EXTRA_ACTIONS = new Set(['timer', 'close', 'end', 'responses']);

const CACHE_MS = 30_000;
const CACHE_MAX = 500;

const isStaff = (role: string) => role === 'admin' || role === 'super_admin';

@Injectable()
export class LiveAccessService {
  // "<userId>|<courseKey>" -> classes the teacher may open
  private readonly cache = new Map<string, { at: number; classes: Set<string> }>();

  constructor(
    private readonly auth: ClassAuthService,
    private readonly classroom: ClassClassroomService,
    private readonly store: LiveStore,
  ) {}

  /** The signed-in LMS user of a socket handshake (null: not signed in). */
  async userFromCookie(cookieHeader: string | undefined): Promise<ClassSessionUser | null> {
    const token = readCookie(cookieHeader, CLASS_COOKIE);
    if (!token) return null;
    try {
      const user = await this.auth.authenticate(token);
      return user.mustChangePassword ? null : user;
    } catch {
      return null;
    }
  }

  /** May this user run `action` on live item `slug`? */
  async allows(user: ClassSessionUser | null, kind: LiveKind, slug: string, action: string): Promise<boolean> {
    if (!user) return false;
    if (isStaff(user.role)) return true;
    if (user.role !== 'teacher') return false;
    if (!TEACHER_ACTIONS[kind].has(action)) {
      if (kind !== 'activities' || !TEACHER_EXTRA_ACTIONS.has(action)) return false;
      const session = await this.store.activitySessions.findOne({ slug });
      if (!session?.settings?.teacherControl) return false;
    }

    const target = liveClassOf(slug);
    if (!target) return false;
    return (await this.teacherClasses(user, target.batch.courseKey)).has(target.classSlug);
  }

  /** Lists of every live item: admins only. */
  isAdmin(user: ClassSessionUser | null) {
    return !!user && isStaff(user.role);
  }

  private async teacherClasses(user: ClassSessionUser, courseKey: string): Promise<Set<string>> {
    const key = `${user.id}|${courseKey}`;
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.classes;

    let classes = new Set<string>();
    try {
      const view = await this.classroom.courseView(courseKey, user);
      classes = new Set(view.classes.filter((c) => c.canOpen).map((c) => c.slug));
    } catch {
      // not a teacher of this course
    }

    if (this.cache.size >= CACHE_MAX) this.cache.clear();
    this.cache.set(key, { at: Date.now(), classes });
    return classes;
  }
}
