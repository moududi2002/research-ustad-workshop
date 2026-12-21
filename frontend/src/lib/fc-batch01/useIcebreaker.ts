// src/lib/fc-batch01/useIcebreaker.ts
'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type {
  IcebreakerAdminView,
  IcebreakerPublicView,
} from '@/data/fc-batch01/live/types';
import {
  adminFetchView,
  clockOffset,
  fetchPublicView,
  getAdminToken,
  getIcebreakerSocket,
} from './icebreaker-client';
import { liveSlug } from './live-scope';

/* ------------------------------------------------------------------ */
/* Public live view (slide + student page)                             */
/* ------------------------------------------------------------------ */

export function useIcebreakerLive(slug: string, opts?: { enabled?: boolean; clientToken?: string }) {
  slug = liveSlug(slug);
  const enabled = opts?.enabled ?? true;
  const clientToken = opts?.clientToken;
  const [view, setView] = useState<IcebreakerPublicView | null>(null);
  const [answered, setAnswered] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const offset = useRef(0);

  const apply = useCallback((v: IcebreakerPublicView) => {
    offset.current = clockOffset(v);
    setView(v);
    if (v.answered) setAnswered(v.answered);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;

    fetchPublicView(slug, clientToken)
      .then((v) => alive && apply(v))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : 'Could not load'));

    const s = getIcebreakerSocket(slug);
    const onState = (v: IcebreakerPublicView) => {
      if (v.slug !== slug) return;
      // socket broadcasts don't know this browser — keep our answered list
      apply({ ...v, answered: undefined });
      setError(null);
    };
    const join = () => {
      setConnected(true);
      s.emit('ib:join', { slug });
    };
    const onDisconnect = () => setConnected(false);

    s.on('ib:state', onState);
    s.on('connect', join);
    s.on('disconnect', onDisconnect);
    if (s.connected) join();

    return () => {
      alive = false;
      s.off('ib:state', onState);
      s.off('connect', join);
      s.off('disconnect', onDisconnect);
      s.emit('ib:leave', { slug });
    };
  }, [slug, enabled, clientToken, apply]);

  const markAnswered = useCallback((qid: string, v?: IcebreakerPublicView) => {
    setAnswered((a) => (a.includes(qid) ? a : [...a, qid]));
    if (v) apply({ ...v, answered: undefined });
  }, [apply]);

  return { view, answered, markAnswered, error, connected, offset };
}

/* ------------------------------------------------------------------ */
/* Admin live view (admin panel + presenter controls)                  */
/* ------------------------------------------------------------------ */

export function useIcebreakerAdmin(slug: string, opts?: { enabled?: boolean }) {
  slug = liveSlug(slug);
  const enabled = opts?.enabled ?? true;
  const [view, setView] = useState<IcebreakerAdminView | null>(null);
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

    adminFetchView(slug)
      .then((v) => alive && setView(v))
      .catch((e: unknown) => {
        if (!alive) return;
        const status = (e as { status?: number }).status;
        if (status === 401) setDenied(true);
        else setError(e instanceof Error ? e.message : 'Could not load');
      });

    const s = getIcebreakerSocket(slug);
    const onState = (v: IcebreakerAdminView) => v.slug === slug && setView(v);
    const onDenied = () => setDenied(true);
    const join = () => s.emit('ib:admin-join', { slug, token });

    s.on('ib:admin-state', onState);
    s.on('ib:admin-denied', onDenied);
    s.on('connect', join);
    if (s.connected) join();

    return () => {
      alive = false;
      s.off('ib:admin-state', onState);
      s.off('ib:admin-denied', onDenied);
      s.off('connect', join);
    };
  }, [slug, enabled]);

  return { view, setView, denied, error, setError };
}

/* ------------------------------------------------------------------ */
/* Countdown                                                           */
/* ------------------------------------------------------------------ */

function subscribeTick(cb: () => void) {
  const id = setInterval(cb, 250);
  return () => clearInterval(id);
}

/** Seconds left in the current answer window (null when not counting). */
export function useSecondsLeft(endsAt: string | null | undefined, offsetMs: number, active: boolean) {
  const get = () => {
    if (!active || !endsAt) return null;
    const ms = new Date(endsAt).getTime() - (Date.now() + offsetMs);
    return Math.max(0, Math.ceil(ms / 1000));
  };
  return useSyncExternalStore(subscribeTick, get, () => null);
}

/** true when an admin token exists in this browser. */
export function useHasAdminToken(): boolean {
  return useSyncExternalStore(
    subscribeTick,
    () => Boolean(getAdminToken()),
    () => false,
  );
}

/** window.location.origin on the client, '' during SSR. */
export function useOrigin(): string {
  return useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => '',
  );
}
