// classroom-backend/src/fc-batch01/access/classroom-access.service.ts
//
// Who may drive the Batch-01 live activities.
//
//   1. LMS login (class_token cookie of workshop.researchustad.org).
//      The LMS backend is asked who the user is:
//        GET {LMS_API_URL}/api/class/classroom/authz
//      - Admin / Super Admin : everything (admin panel + slides).
//      - Teacher             : only the in-slide actions, and only for the
//                              class(es) he or she teaches.
//   2. The old admin login of this backend (Bearer JWT) still works, so the
//      old admin panel keeps working until it is switched off.

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

export type ClassroomRole = 'admin' | 'teacher';

export interface ClassroomAccess {
  role: ClassroomRole;
  userId: string;
  // Class numbers (1–5) the user may present.
  classes: number[];
}

interface LmsAuthz {
  role: 'super_admin' | 'admin' | 'teacher' | 'student';
  userId: string;
  presentClasses: number[];
}

// Actions a teacher may use from inside the slides (presenter controls).
// Everything else (timer, close, end, reset, hide answers, lists) is admin only.
const TEACHER_ACTIONS = {
  activities: new Set(['admin', 'start', 'next', 'goto', 'reveal']),
  icebreaker: new Set(['admin', 'next']),
};

const CACHE_MS = 30_000;
const CACHE_MAX = 500;

export function classOfSlug(slug: string): number | null {
  const m = /^fc-batch01-class(\d{2})-/.exec(slug);
  return m ? Number(m[1]) : null;
}

@Injectable()
export class ClassroomAccessService {
  private readonly logger = new Logger(ClassroomAccessService.name);
  private readonly cache = new Map<string, { at: number; access: ClassroomAccess | null }>();

  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
  ) {}

  /** Identity from the request: legacy admin token first, then the LMS cookie. */
  async resolve(input: { bearer?: string; cookie?: string }): Promise<ClassroomAccess | null> {
    if (input.bearer) {
      try {
        const payload = await this.jwt.verifyAsync<{ sub?: string }>(input.bearer);
        return { role: 'admin', userId: `legacy:${payload.sub ?? ''}`, classes: [1, 2, 3, 4, 5] };
      } catch {
        // fall through to the LMS cookie
      }
    }

    const token = this.classToken(input.cookie);
    if (!token) return null;

    const hit = this.cache.get(token);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.access;

    const access = await this.askLms(token);
    if (this.cache.size >= CACHE_MAX) this.cache.clear();
    this.cache.set(token, { at: Date.now(), access });
    return access;
  }

  /** May this user run `action` on activity/ice-breaker `slug`? */
  allows(
    access: ClassroomAccess | null,
    kind: 'activities' | 'icebreaker',
    slug: string,
    action: string,
  ): boolean {
    if (!access) return false;
    if (access.role === 'admin') return true;

    const cls = classOfSlug(slug);
    if (cls === null || !access.classes.includes(cls)) return false;
    return TEACHER_ACTIONS[kind].has(action);
  }

  private classToken(cookieHeader?: string): string | null {
    if (!cookieHeader) return null;
    for (const part of cookieHeader.split(';')) {
      const i = part.indexOf('=');
      if (i < 0) continue;
      if (part.slice(0, i).trim() === 'class_token') {
        const value = decodeURIComponent(part.slice(i + 1).trim());
        return value || null;
      }
    }
    return null;
  }

  private async askLms(token: string): Promise<ClassroomAccess | null> {
    const base = (this.config.get<string>('lmsApiUrl') || 'http://127.0.0.1:4000').replace(/\/$/, '');
    try {
      const res = await fetch(`${base}/api/class/classroom/authz`, {
        headers: { Cookie: `class_token=${encodeURIComponent(token)}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return null;
      const body = (await res.json()) as LmsAuthz;

      if (body.role === 'admin' || body.role === 'super_admin') {
        return { role: 'admin', userId: body.userId, classes: [1, 2, 3, 4, 5] };
      }
      if (body.role === 'teacher' && Array.isArray(body.presentClasses) && body.presentClasses.length > 0) {
        return { role: 'teacher', userId: body.userId, classes: body.presentClasses.map(Number) };
      }
      return null;
    } catch (e) {
      this.logger.warn(`LMS check failed: ${e instanceof Error ? e.message : String(e)}`);
      return null;
    }
  }
}
