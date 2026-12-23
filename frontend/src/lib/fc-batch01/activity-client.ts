// src/lib/fc-batch01/activity-client.ts
'use client';

// REST + socket client for the Batch-01 live activities (1, 2, 3).
// Shares the socket connection and tokens with the ice-breaker client.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActivityAdminView, ActivityPublicView } from '@/data/fc-batch01/live/activity-types';
import { getAdminToken, getIcebreakerSocket, IcebreakerApiError, liveApiBase } from './icebreaker-client';
import { liveSlug } from './live-scope';

async function call<T>(slug: string, path: string, init?: RequestInit & { admin?: boolean }): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
  if (init?.admin) {
    const token = getAdminToken();
    if (!token) throw new IcebreakerApiError(401, 'Login required');
  }
  let res: Response;
  try {
    res = await fetch(`${liveApiBase('activities', slug)}${path}`, { ...init, headers, cache: 'no-store', credentials: 'include' });
  } catch {
    throw new IcebreakerApiError(0, 'Network error — please check your connection');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (Array.isArray(body?.message) ? body.message.join(', ') : body?.message) || `Request failed (${res.status})`;
    throw new IcebreakerApiError(res.status, String(msg));
  }
  return body as T;
}

const enc = encodeURIComponent;

export async function fetchActivity(slug: string, clientToken?: string) {
  slug = liveSlug(slug);
  const qs = clientToken ? `?clientToken=${enc(clientToken)}` : '';
  return (await call<{ view: ActivityPublicView }>(slug, `/${enc(slug)}${qs}`)).view;
}

export async function joinActivity(slug: string, clientToken: string) {
  slug = liveSlug(slug);
  return (
    await call<{ view: ActivityPublicView }>(slug, `/${enc(slug)}/join`, {
      method: 'POST',
      body: JSON.stringify({ clientToken }),
    })
  ).view;
}

export async function respondActivity(
  slug: string,
  body: { itemId: string; clientToken: string; payload: Record<string, string> },
) {
  slug = liveSlug(slug);
  return (
    await call<{ view: ActivityPublicView }>(slug, `/${enc(slug)}/respond`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  ).view;
}

export type ActivityAdminAction = 'start' | 'next' | 'goto' | 'timer' | 'close' | 'end' | 'reset' | 'reveal' | 'settings';

export async function activityAdmin(
  slug: string,
  action: ActivityAdminAction,
  body?: Record<string, unknown>,
): Promise<ActivityAdminView> {
  slug = liveSlug(slug);
  return (
    await call<{ view: ActivityAdminView }>(slug, `/${enc(slug)}/${action}`, {
      method: 'POST',
      body: JSON.stringify(body ?? {}),
      admin: true,
    })
  ).view;
}

export async function activityAdminView(slug: string) {
  slug = liveSlug(slug);
  return (await call<{ view: ActivityAdminView }>(slug, `/${enc(slug)}/admin`, { admin: true })).view;
}

export async function activitySetHidden(slug: string, id: string, hidden: boolean) {
  slug = liveSlug(slug);
  const path = hidden ? `/${enc(slug)}/responses/${enc(id)}` : `/${enc(slug)}/responses/${enc(id)}/restore`;
  return (await call<{ view: ActivityAdminView }>(slug, path, { method: hidden ? 'DELETE' : 'POST', admin: true })).view;
}

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

/** Live public view. With clientToken the student is registered as joined. */
export function useActivityLive(slug: string, opts?: { enabled?: boolean; clientToken?: string }) {
  slug = liveSlug(slug);
  const enabled = opts?.enabled ?? true;
  const clientToken = opts?.clientToken;
  const [view, setView] = useState<ActivityPublicView | null>(null);
  const [mine, setMine] = useState<Record<string, Record<string, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const offset = useRef(0);

  const apply = useCallback((v: ActivityPublicView) => {
    offset.current = new Date(v.serverNow).getTime() - Date.now();
    // socket broadcasts carry no per-phone data: keep this phone's swap assignment
    setView((prev) =>
      v.design && v.design.assigned === undefined && prev?.design?.assigned !== undefined && prev.design.phase === v.design.phase
        ? { ...v, design: { ...v.design, assigned: prev.design.assigned } }
        : v,
    );
    if (v.mine) setMine(v.mine);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;

    const load = clientToken ? joinActivity(slug, clientToken) : fetchActivity(slug);
    load
      .then((v) => {
        if (!alive) return;
        apply(v);
        setOffline(false);
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setOffline(true);
        setError(e instanceof Error ? e.message : 'Could not load');
      });

    const s = getIcebreakerSocket(slug);
    const onState = (v: ActivityPublicView) => {
      if (v.slug !== slug) return;
      apply({ ...v, mine: undefined });
      setOffline(false);
      setError(null);
    };
    const join = () => s.emit('act:join', { slug });
    s.on('act:state', onState);
    s.on('connect', join);
    if (s.connected) join();

    return () => {
      alive = false;
      s.off('act:state', onState);
      s.off('connect', join);
      s.emit('act:leave', { slug });
    };
  }, [slug, enabled, clientToken, apply]);

  // Phone-specific data (own answers with points, swap assignment) is not in
  // the socket broadcast — re-read it when the presenter reveals or moves on.
  const revealedKey = view?.revealed.join(',') ?? '';
  const stepKey = view ? `${view.status}:${view.currentIndex}` : '';
  useEffect(() => {
    if (!enabled || !clientToken || !stepKey) return;
    let alive = true;
    const t = setTimeout(() => {
      fetchActivity(slug, clientToken)
        .then((v) => {
          if (alive) apply(v);
        })
        .catch(() => {});
    }, Math.random() * 700);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [slug, enabled, clientToken, revealedKey, stepKey, apply]);

  const recordMine = useCallback(
    (itemId: string, payload: Record<string, string>, v?: ActivityPublicView) => {
      setMine((m) => ({ ...m, [itemId]: payload }));
      if (v) apply({ ...v, mine: undefined });
    },
    [apply],
  );

  return { view, mine, recordMine, error, offline, offset };
}

/** Live admin view (counts) — needs the admin token in this browser. */
export function useActivityAdmin(slug: string, opts?: { enabled?: boolean }) {
  slug = liveSlug(slug);
  const enabled = opts?.enabled ?? true;
  const [view, setView] = useState<ActivityAdminView | null>(null);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const token = getAdminToken();
    if (!token) {
      const id = requestAnimationFrame(() => setDenied(true));
      return () => cancelAnimationFrame(id);
    }
    let alive = true;
    activityAdminView(slug)
      .then((v) => alive && setView(v))
      .catch((e: unknown) => {
        if (!alive) return;
        if ((e as { status?: number }).status === 401) setDenied(true);
        else setError(e instanceof Error ? e.message : 'Could not load');
      });

    const s = getIcebreakerSocket(slug);
    const onState = (v: ActivityAdminView) => v.slug === slug && setView(v);
    const onDenied = (p: { slug?: string }) => p?.slug === slug && setDenied(true);
    const join = () => s.emit('act:admin-join', { slug, token });
    s.on('act:admin-state', onState);
    s.on('act:admin-denied', onDenied);
    s.on('connect', join);
    if (s.connected) join();
    return () => {
      alive = false;
      s.off('act:admin-state', onState);
      s.off('act:admin-denied', onDenied);
      s.off('connect', join);
    };
  }, [slug, enabled]);

  return { view, setView, denied, error, setError };
}

/** Presenter action with busy/error state (Next, Reveal …). */
export function usePresenterAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async (name: string, fn: () => Promise<unknown>) => {
    setBusy(name);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
      return false;
    } finally {
      setBusy(null);
    }
  }, []);
  return { busy, error, run };
}
