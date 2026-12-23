// src/lib/fc-batch01/server-access.ts
//
// Server-side access check of the classroom pages. Asks the LMS backend
// (with the visitor's class_token cookie) what this user may do:
//   GET /api/class/classroom/fc-batch01
// Pages call it before rendering, so locked slides never reach the browser.

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

export interface ClassroomClassAccess {
  number: number;
  slug: string;
  sessionId: string | null;
  title: string | null;
  startsAt: string | null;
  endsAt: string | null;
  status: string | null;
  finished: boolean;
  teachers: string[];
  canOpen: boolean;
  canDownload: boolean;
  // Teachers only: the Admin's .md instruction for this class.
  instruction?: { id: string; name: string; size: number } | null;
}

export interface ClassroomCourseAccess {
  key: string;
  title: string;
  role: 'super_admin' | 'admin' | 'teacher' | 'student';
  canPresent: boolean;
  classes: ClassroomClassAccess[];
  // Slide settings from Classroom Management (courses that have them).
  deck?: { hiddenSlides: string[]; motion: 'full' | 'calm'; slideTimer: boolean; studentPdf: boolean };
}

// The LMS backend as seen from the Next.js server (same machine in production).
const lmsUrl = () =>
  (process.env.LMS_INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');

// /login that returns to the page being opened (set by the middleware).
async function loginUrl() {
  const path = (await headers()).get('x-ru-path');
  return path && path.startsWith('/') && !path.startsWith('//') ? `/login?next=${encodeURIComponent(path)}` : '/login';
}

export async function getCourseAccess(courseKey = 'fc-batch01'): Promise<ClassroomCourseAccess> {
  const token = (await cookies()).get('class_token')?.value;
  if (!token) redirect(await loginUrl());

  const res = await fetch(`${lmsUrl()}/api/class/classroom/${encodeURIComponent(courseKey)}`, {
    headers: { Cookie: `class_token=${encodeURIComponent(token)}`, Accept: 'application/json' },
    cache: 'no-store',
  });

  if (res.status === 401) redirect(await loginUrl());
  if (res.status === 403) {
    const body = (await res.json().catch(() => null)) as { code?: string } | null;
    redirect(body?.code === 'PASSWORD_CHANGE_REQUIRED' ? '/class/change-password' : '/class/classroom');
  }
  if (res.status === 404) redirect('/class/classroom');
  if (!res.ok) throw new Error(`Classroom access check failed (${res.status})`);

  return (await res.json()) as ClassroomCourseAccess;
}

/** The class of this page, or back to the course page when not allowed. */
export async function requireClass(
  slug: string,
  need: 'open' | 'download',
  courseKey = 'fc-batch01',
  home = '/fc-batch01',
) {
  const access = await getCourseAccess(courseKey);
  const cls = access.classes.find((c) => c.slug === slug);
  if (!cls || !(need === 'open' ? cls.canOpen : cls.canDownload)) redirect(home);
  return { access, cls };
}
