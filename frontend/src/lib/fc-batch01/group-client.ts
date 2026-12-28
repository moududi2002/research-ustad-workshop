// src/lib/fc-batch01/group-client.ts
'use client';

// REST + socket client of the virtual groups. Groups run on the LMS backend
// for every batch (Batch-01 too), because students are recognised by their
// LMS login. The pages use the Batch-01 slugs; liveSlug() turns them into the
// slugs of the batch whose page is open.

import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  GroupActivityItem,
  GroupMessageView,
  GroupMonitorMessage,
  GroupMonitorView,
  GroupRoomView,
  GroupSharedView,
  GroupStudentView,
} from '@/data/fc-batch01/live/group-types';
import { IcebreakerApiError } from './icebreaker-client';
import { liveSlug } from './live-scope';

const lmsBase = () => (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');

async function call<T>(slug: string, path = '', body?: Record<string, unknown>): Promise<T> {
  let res: Response;
  try {
    // No slug: the list of activities.
    res = await fetch(`${lmsBase()}/api/classroom/groups${slug && `/${encodeURIComponent(liveSlug(slug))}`}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      credentials: 'include',
    });
  } catch {
    throw new IcebreakerApiError(0, 'Network error — please check your connection');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (Array.isArray(data?.message) ? data.message.join(', ') : data?.message) || `Request failed (${res.status})`;
    throw new IcebreakerApiError(res.status, String(msg));
  }
  return data as T;
}

export type StudentAction = 'enter' | 'join' | 'leave' | 'name' | 'pen' | 'submit' | 'reopen' | 'vote';

export const groupPost = async (slug: string, action: StudentAction, body: Record<string, unknown> = {}) =>
  (await call<{ view: GroupStudentView }>(slug, `/${action}`, body)).view;
export const groupDraft = (slug: string, values: Record<string, string>) => call(slug, '/draft', { values });
export const groupChat = async (slug: string, text: string) =>
  (await call<{ message: GroupMessageView }>(slug, '/chat', { text })).message;

/** Activities of the "Class Activity" menu. */
export const groupActivities = async () => (await call<{ activities: GroupActivityItem[] }>('')).activities;
/** Admin: open the activity for students, change the deadline, end the writing. */
export const groupHomework = (slug: string, action: 'open' | 'due' | 'close', dueAt?: string) =>
  groupAdminPost(slug, '/homework', { action, ...(dueAt ? { dueAt } : {}) });

export type GroupControl = 'start' | 'timer' | 'merge' | 'vote' | 'end' | 'key';
export const groupControl = async (slug: string, action: GroupControl, durationSec?: number) =>
  (await call<{ view: GroupMonitorView }>(slug, '/control', { action, ...(durationSec ? { durationSec } : {}) })).view;
export const groupAdminPost = async (slug: string, path: string, body: Record<string, unknown> = {}) =>
  (await call<{ view: GroupMonitorView }>(slug, path, body)).view;
export const groupMessages = async (slug: string, groupId: string) =>
  (await call<{ messages: GroupMonitorMessage[] }>(slug, `/monitor/${groupId}`)).messages;
export const groupHideMessage = async (slug: string, id: string, hidden: boolean) =>
  (await call<{ messages: GroupMonitorMessage[] }>(slug, `/messages/${id}`, { hidden })).messages;

/* ------------------------------------------------------------------ */
/* Socket                                                              */
/* ------------------------------------------------------------------ */

let socket: Socket | null = null;

// Own connection, opened only on a page with groups: the server reads the
// login cookie when the connection starts, so it must not be older than the login.
function groupSocket(): Socket {
  socket ??= io(`${lmsBase()}/classroom-live`, {
    withCredentials: true,
    forceNew: true,
    transports: ['websocket', 'polling'],
    reconnectionDelay: 800,
    reconnectionDelayMax: 5000,
  });
  return socket;
}

/** Listens on the page of `slug`; `onConnect` runs at every (re)connection. */
function useGroupSocket(slug: string, on: boolean, handlers: Record<string, (e: never) => void>, onConnect: () => void) {
  const latest = useRef({ handlers, onConnect });
  useEffect(() => {
    latest.current = { handlers, onConnect };
  });
  const names = Object.keys(handlers).join(',');

  useEffect(() => {
    if (!on) return;
    const s = groupSocket();
    const live = liveSlug(slug);
    const join = () => {
      s.emit('grp:join', { slug: live });
      latest.current.onConnect();
    };
    const listeners = names.split(',').map((name) => {
      const fn = (e: { slug?: string }) => {
        if (e?.slug === live) latest.current.handlers[name]?.(e as never);
      };
      s.on(name, fn);
      return [name, fn] as const;
    });
    s.on('connect', join);
    if (s.connected) s.emit('grp:join', { slug: live });

    // Without a socket (blocked network) the page asks every few seconds.
    const poll = setInterval(() => {
      if (!s.connected) latest.current.onConnect();
    }, 6000);

    return () => {
      clearInterval(poll);
      listeners.forEach(([name, fn]) => s.off(name, fn));
      s.off('connect', join);
      s.emit('grp:leave', { slug: live });
    };
  }, [slug, on, names]);
}

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

/** loading · off: group mode is not used, show the simple activity · on */
export type GroupMode = 'loading' | 'off' | 'on';

const offsetOf = (v: { serverNow: string }) => new Date(v.serverNow).getTime() - Date.now();

/** Page of one student. */
export function useGroupStudent(slug: string) {
  const [view, setView] = useState<GroupStudentView | null>(null);
  const [failed, setFailed] = useState(0);
  const [offset, setOffset] = useState(0);
  const entering = useRef(false);

  const apply = useCallback((v: GroupStudentView) => {
    setOffset(offsetOf(v.shared));
    setView(v);
  }, []);

  const reload = useCallback(async () => {
    try {
      let v = await call<{ view: GroupStudentView }>(slug).then((r) => r.view);
      if (v.shared.enabled && v.allowed && !v.me && !entering.current) {
        entering.current = true;
        try {
          v = await groupPost(slug, 'enter');
        } finally {
          entering.current = false;
        }
      }
      apply(v);
      setFailed(0);
    } catch (e) {
      // An older server has no groups at all: use the simple activity.
      setFailed((n) => ((e as { status?: number }).status === 404 ? 99 : n + 1));
    }
  }, [slug, apply]);

  useEffect(() => {
    const id = setTimeout(() => void reload(), 0);
    return () => clearTimeout(id);
  }, [reload]);

  // First load failed: try again a few times.
  useEffect(() => {
    if (view || failed === 0 || failed >= 4) return;
    const id = setTimeout(() => void reload(), 1500);
    return () => clearTimeout(id);
  }, [view, failed, reload]);

  useGroupSocket(
    slug,
    Boolean(view),
    {
      'grp:shared': (shared: GroupSharedView) => {
        setOffset(offsetOf(shared));
        setView((v) => v && { ...v, shared });
        // Group mode was switched on while the page was open.
        if (shared.enabled && view?.allowed && !view.me) void reload();
      },
      'grp:room': ({ room }: { room: GroupRoomView }) => setView((v) => (v?.room?.id === room.id ? { ...v, room } : v)),
      'grp:message': ({ groupId, message }: { groupId: string; message: GroupMessageView }) =>
        setView((v) => (v?.room?.id === groupId ? { ...v, messages: withMessage(v.messages, message) } : v)),
      'grp:moved': () => void reload(),
    },
    () => void reload(),
  );

  const addMessage = useCallback(
    (m: GroupMessageView) => setView((v) => v && { ...v, messages: withMessage(v.messages, m) }),
    [],
  );

  const mode: GroupMode = view ? (view.shared.enabled ? 'on' : 'off') : failed >= 4 ? 'off' : 'loading';
  return { mode, view, apply, reload, addMessage, offset };
}

function withMessage(list: GroupMessageView[], m: GroupMessageView) {
  return list.some((x) => x.id === m.id) ? list.map((x) => (x.id === m.id ? m : x)) : [...list, m];
}

/** The part everybody sees (slide). */
export function useGroupShared(slug: string, enabled: boolean) {
  const [shared, setShared] = useState<GroupSharedView | null>(null);
  const [offset, setOffset] = useState(0);

  const apply = useCallback((v: GroupSharedView) => {
    setOffset(offsetOf(v));
    setShared(v);
  }, []);
  const reload = useCallback(() => {
    call<{ view: GroupStudentView }>(slug)
      .then((r) => apply(r.view.shared))
      .catch(() => {});
  }, [slug, apply]);

  useEffect(() => {
    if (enabled) reload();
  }, [enabled, reload]);
  useGroupSocket(slug, enabled, { 'grp:shared': apply as (e: never) => void }, reload);

  return { shared: enabled ? shared : null, apply, offset };
}

/** Instructor's list with real names. */
export function useGroupMonitor(slug: string) {
  const [view, setView] = useState<GroupMonitorView | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  /** grows when the chat of a group changed */
  const [chatTick, setChatTick] = useState<Record<string, number>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reload = useCallback(() => {
    call<{ view: GroupMonitorView }>(slug, '/monitor')
      .then((r) => {
        setView(r.view);
        setError(null);
      })
      .catch((e: unknown) =>
        setError({ status: (e as { status?: number }).status ?? 0, message: e instanceof Error ? e.message : 'Could not load' }),
      );
  }, [slug]);
  const soon = useCallback(() => {
    timer.current ??= setTimeout(() => {
      timer.current = null;
      reload();
    }, 700);
  }, [reload]);

  useEffect(() => {
    reload();
    return () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    };
  }, [reload]);
  useGroupSocket(
    slug,
    true,
    {
      'grp:monitor': soon,
      'grp:monitor-message': ({ groupId }: { groupId: string }) => setChatTick((t) => ({ ...t, [groupId]: (t[groupId] ?? 0) + 1 })),
    },
    reload,
  );

  return { view, setView, error, chatTick };
}
