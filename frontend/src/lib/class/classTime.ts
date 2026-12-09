// frontend/src/lib/class/classTime.ts
//
// Day / time helpers for the routine (Bangladesh time, UTC+6) and a clock
// that follows the server time, so a wrong computer clock does not break
// the countdown.

'use client';

import { useEffect, useState } from 'react';

const DHAKA = 'Asia/Dhaka';

// "2026-12-19" in Dhaka time.
export function dhakaDayKey(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: DHAKA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

export function formatDayHeading(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: DHAKA,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso));
}

export function formatClock(iso: string | null | undefined): string {
  if (!iso) return '—';

  return new Intl.DateTimeFormat('en-GB', {
    timeZone: DHAKA,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso));
}

/**
 * Current time in ms, updated every second, corrected by the difference
 * between the server time (from the last API response) and this computer.
 */
export function useServerClock(serverNow: string | null | undefined): number {
  const [offset, setOffset] = useState(0);
  const [tick, setTick] = useState(() => Date.now());

  useEffect(() => {
    if (!serverNow) return;

    const server = new Date(serverNow).getTime();

    if (!Number.isNaN(server)) setOffset(server - Date.now());
  }, [serverNow]);

  useEffect(() => {
    const timer = window.setInterval(() => setTick(Date.now()), 1000);

    return () => window.clearInterval(timer);
  }, []);

  return tick + offset;
}

export function splitDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));

  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}