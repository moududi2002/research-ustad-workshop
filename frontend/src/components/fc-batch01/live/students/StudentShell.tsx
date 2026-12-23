// src/components/fc-batch01/live/students/StudentShell.tsx
'use client';

import Image from 'next/image';
import { useSyncExternalStore } from 'react';
import { FiClock, FiLoader, FiWifiOff } from 'react-icons/fi';
import { getClientToken } from '@/lib/fc-batch01/icebreaker-client';
import { useSecondsLeft } from '@/lib/fc-batch01/useIcebreaker';
import { cn } from '@/lib/utils';

const noop = () => () => {};

/** Stable per-browser token ('' during SSR). */
export function useClientToken() {
  return useSyncExternalStore(noop, getClientToken, () => '');
}

export function StudentShell({
  heading,
  sub,
  wide,
  offline,
  footer = 'Research Ustad · Research Foundation Course',
  children,
}: {
  heading: string;
  sub: string;
  wide?: boolean;
  offline?: boolean;
  footer?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface-muted">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className={cn('mx-auto flex h-14 items-center gap-3 px-4', wide ? 'max-w-5xl' : 'max-w-xl')}>
          <Image src="/RU_logo.png" alt="Research Ustad" width={28} height={28} className="rounded-md" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{heading}</p>
            <p className="text-[11px] uppercase tracking-[0.14em] text-accent">{sub}</p>
          </div>
          {offline && <FiWifiOff className="ml-auto h-4 w-4 text-foreground-subtle" aria-label="Reconnecting" />}
        </div>
      </header>
      <main className={cn('mx-auto w-full flex-1 px-4 py-6', wide ? 'max-w-5xl' : 'max-w-xl')}>{children}</main>
      <footer className="pb-6 text-center text-[11px] text-foreground-subtle">{footer}</footer>
    </div>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cn('rounded-2xl border border-border bg-surface p-5 shadow-sm', className)}>{children}</section>;
}

export function Loading({ error }: { error?: string | null }) {
  return (
    <Card>
      {error ? (
        <p className="text-center text-sm text-danger">{error}</p>
      ) : (
        <p className="flex items-center justify-center gap-2 text-sm text-foreground-muted">
          <FiLoader className="h-4 w-4 animate-spin" /> Connecting…
        </p>
      )}
    </Card>
  );
}

export function Waiting({ title = 'Welcome! 👋', text }: { title?: string; text: string }) {
  return (
    <Card>
      <div className="flex flex-col items-center py-6 text-center">
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
          <span className="absolute inset-0 animate-ping rounded-full bg-accent/20" />
          <FiClock className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-serif text-2xl">{title}</h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-foreground-muted">{text}</p>
      </div>
    </Card>
  );
}

export function Countdown({ endsAt, offsetMs, active }: { endsAt: string | null; offsetMs: number; active: boolean }) {
  const secs = useSecondsLeft(endsAt, offsetMs, active);
  if (secs === null) return null;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold tabular-nums',
        secs <= 10 ? 'animate-pulse bg-danger/10 text-danger' : 'bg-highlight/10 text-highlight',
      )}
    >
      <FiClock className="h-3 w-3" />
      {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
    </span>
  );
}

export function SubmitButton({
  ready,
  busy,
  onClick,
  children,
}: {
  ready: boolean;
  busy: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!ready || busy}
      className={cn(
        'flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-semibold transition-colors',
        ready && !busy ? 'bg-accent text-white hover:bg-accent-hover' : 'bg-surface-muted text-foreground-subtle',
      )}
    >
      {busy && <FiLoader className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/** true while the window is open (status live and time left). */
export function useAccepting(view: { status: string; windowEndsAt: string | null } | null, offsetMs: number) {
  const secs = useSecondsLeft(view?.windowEndsAt, offsetMs, view?.status === 'live');
  return view?.status === 'live' && (secs ?? 0) > 0;
}
