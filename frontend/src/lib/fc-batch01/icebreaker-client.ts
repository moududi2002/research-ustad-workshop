// src/lib/fc-batch01/icebreaker-client.ts
'use client';

// REST + Socket.IO client for the Batch-01 live ice-breaker.
// Env (all optional, default = same site; see classroom-backend/README):
//   NEXT_PUBLIC_CLASSROOM_API_URL, NEXT_PUBLIC_CLASSROOM_SOCKET_URL, NEXT_PUBLIC_CLASSROOM_SOCKET_PATH
// Inside the LMS: presenters are signed in with the LMS login (class_token
// cookie, sent automatically). The page tells this module whether the
// signed-in user may present (setPresenterAccess); the classroom backend
// checks the cookie again on every request.

import { io, type Socket } from 'socket.io-client';
import { isLegacySlug, liveSlug } from './live-scope';
import type {
  IcebreakerAdminView,
  IcebreakerPublicView,
} from '@/data/fc-batch01/live/types';

const CLIENT_TOKEN_KEY = 'fc-batch01.client-token';

function apiBase(): string {
  const env = process.env.NEXT_PUBLIC_CLASSROOM_API_URL;
  return env && env.length > 0 ? env.replace(/\/$/, '') : '';
}

// Batch-01 (fc-batch01-…): the old classroom-backend. Other batches: the LMS backend.
function lmsBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');
}

export function liveApiBase(kind: 'icebreaker' | 'activities', slug: string): string {
  return isLegacySlug(slug) ? `${apiBase()}/api/fc-batch01/${kind}` : `${lmsBase()}/api/classroom/${kind}`;
}

/* ------------------------------------------------------------------ */
/* Tokens                                                              */
/* ------------------------------------------------------------------ */

// Marker sent instead of a token: the real check is the login cookie.
export const LMS_SESSION_MARKER = 'lms-session';

let presenterAccess = false;

/** Set by the classroom pages from the LMS access of the signed-in user. */
export function setPresenterAccess(allowed: boolean) {
  presenterAccess = allowed;
}

/** Non-null when this user may drive the live session (admin / own teacher). */
export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return presenterAccess ? LMS_SESSION_MARKER : null;
}

let cachedClientToken: string | null = null;

/** Random per-browser id: one answer per question per phone. */
export function getClientToken(): string {
  if (cachedClientToken) return cachedClientToken;
  cachedClientToken = readOrCreateClientToken();
  return cachedClientToken;
}

function readOrCreateClientToken(): string {
  const make = () =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '')
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  try {
    let t = window.localStorage.getItem(CLIENT_TOKEN_KEY);
    if (!t || !/^[A-Za-z0-9_-]{8,100}$/.test(t)) {
      t = make();
      window.localStorage.setItem(CLIENT_TOKEN_KEY, t);
    }
    return t;
  } catch {
    return make();
  }
}

/* ------------------------------------------------------------------ */
/* REST                                                                */
/* ------------------------------------------------------------------ */

export class IcebreakerApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'IcebreakerApiError';
  }
}

async function call<T>(slug: string, path: string, init?: RequestInit & { admin?: boolean }): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (init?.admin) {
    const token = getAdminToken();
    if (!token) throw new IcebreakerApiError(401, 'Login required');
  }
  let res: Response;
  try {
    res = await fetch(`${liveApiBase('icebreaker', slug)}${path}`, { ...init, headers, cache: 'no-store', credentials: 'include' });
  } catch {
    throw new IcebreakerApiError(0, 'Network error — please check your connection');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (Array.isArray(body?.message) ? body.message.join(', ') : body?.message) ||
      `Request failed (${res.status})`;
    throw new IcebreakerApiError(res.status, String(msg));
  }
  return body as T;
}

export async function fetchPublicView(slug: string, clientToken?: string) {
  slug = liveSlug(slug);
  const qs = clientToken ? `?clientToken=${encodeURIComponent(clientToken)}` : '';
  const r = await call<{ view: IcebreakerPublicView }>(slug, `/${encodeURIComponent(slug)}${qs}`);
  return r.view;
}

export async function submitAnswer(
  slug: string,
  body: { questionId: string; clientToken: string; optionId?: string; text?: string },
) {
  slug = liveSlug(slug);
  const r = await call<{ view: IcebreakerPublicView }>(slug, `/${encodeURIComponent(slug)}/respond`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return r.view;
}

type AdminAction = 'start' | 'next' | 'goto' | 'timer' | 'close' | 'end' | 'reset';

export async function adminAction(
  slug: string,
  action: AdminAction,
  body?: Record<string, unknown>,
): Promise<IcebreakerAdminView> {
  slug = liveSlug(slug);
  const r = await call<{ view: IcebreakerAdminView }>(
    slug,
    `/${encodeURIComponent(slug)}/${action}`,
    { method: 'POST', body: JSON.stringify(body ?? {}), admin: true },
  );
  return r.view;
}

export async function adminFetchView(slug: string): Promise<IcebreakerAdminView> {
  slug = liveSlug(slug);
  const r = await call<{ view: IcebreakerAdminView }>(slug, `/${encodeURIComponent(slug)}/admin`, {
    admin: true,
  });
  return r.view;
}

export async function adminSetHidden(slug: string, id: string, hidden: boolean) {
  slug = liveSlug(slug);
  const path = hidden
    ? `/${encodeURIComponent(slug)}/responses/${encodeURIComponent(id)}`
    : `/${encodeURIComponent(slug)}/responses/${encodeURIComponent(id)}/restore`;
  const r = await call<{ view: IcebreakerAdminView }>(slug, path, {
    method: hidden ? 'DELETE' : 'POST',
    admin: true,
  });
  return r.view;
}

/* ------------------------------------------------------------------ */
/* Socket                                                              */
/* ------------------------------------------------------------------ */

let socket: Socket | null = null;
let lmsSocket: Socket | null = null;

/**
 * Shared live connection for this slug: the /fc-batch01 namespace of the old
 * classroom-backend (Batch-01), or /classroom-live of the LMS backend.
 */
export function getIcebreakerSocket(slug: string): Socket {
  if (!isLegacySlug(slug)) {
    lmsSocket ??= io(`${lmsBase()}/classroom-live`, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 800,
      reconnectionDelayMax: 5000,
    });
    return lmsSocket;
  }
  if (socket) return socket;
  const url = process.env.NEXT_PUBLIC_CLASSROOM_SOCKET_URL?.replace(/\/$/, '');
  const path = process.env.NEXT_PUBLIC_CLASSROOM_SOCKET_PATH || '/classroom-socket.io';
  socket = io(url ? `${url}/fc-batch01` : '/fc-batch01', {
    path,
    withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 800,
    reconnectionDelayMax: 5000,
  });
  return socket;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Milliseconds between the server clock and this device. */
export function clockOffset(view: Pick<IcebreakerPublicView, 'serverNow'>): number {
  return new Date(view.serverNow).getTime() - Date.now();
}
