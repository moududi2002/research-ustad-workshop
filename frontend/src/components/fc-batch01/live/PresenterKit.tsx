// src/components/fc-batch01/live/PresenterKit.tsx
'use client';

// Small building blocks shared by the live activity slides:
// QR badge + full-stage QR, stage overlay, status pill with countdown,
// joined/submitted counters.

import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { FiClock, FiMaximize2 } from 'react-icons/fi';
import { useSecondsLeft } from '@/lib/fc-batch01/useIcebreaker';
import { cn } from '@/lib/utils';

export function QrBadge({
  url,
  onOpen,
  disabled,
  label = 'Scan to answer',
}: {
  url: string;
  onOpen: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={disabled || !url}
      aria-label="Show QR code larger"
      className="flex h-[92px] shrink-0 items-center gap-2.5 rounded-2xl border border-border bg-surface px-2.5 text-left shadow-sm transition-colors hover:border-accent!"
    >
      <span className="rounded-lg bg-white p-1">
        {url ? (
          <QRCodeSVG value={url} size={72} marginSize={0} />
        ) : (
          <span className="block h-[72px] w-[72px] rounded bg-surface-muted" />
        )}
      </span>
      <span className="w-[74px] text-[12px] font-bold leading-snug text-foreground">
        {label}
        {!disabled && (
          <span className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-accent">
            <FiMaximize2 className="h-3 w-3" aria-hidden /> Enlarge
          </span>
        )}
      </span>
    </button>
  );
}

export function StageOverlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      {children}
    </motion.div>
  );
}

export function QrBig({ url, note }: { url: string; note?: string }) {
  return (
    <motion.div
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.9, opacity: 0 }}
      className="flex flex-col items-center rounded-3xl bg-surface p-8 shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <p className="text-[13px] font-bold uppercase tracking-[0.18em] text-accent">Scan to answer</p>
      <div className="mt-4 rounded-2xl bg-white p-4">
        <QRCodeSVG value={url} size={400} marginSize={0} />
      </div>
      <p className="mt-4 font-mono text-[18px] font-semibold text-foreground">{url.replace(/^https?:\/\//, '')}</p>
      <p className="mt-1 text-[13px] text-foreground-subtle">
        {note ?? 'Answers open when the instructor starts the activity'} · click anywhere to close
      </p>
    </motion.div>
  );
}

/** Not started · mm:ss · Time’s up · Finished */
export function LiveStatusPill({
  status,
  endsAt,
  offsetMs,
  className,
}: {
  status: 'idle' | 'live' | 'ended' | 'offline';
  endsAt: string | null | undefined;
  offsetMs: number;
  className?: string;
}) {
  const secs = useSecondsLeft(endsAt, offsetMs, status === 'live');
  const base = 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold';
  if (status === 'offline') return <span className={cn(base, 'bg-surface-muted text-foreground-subtle', className)}>Offline mode</span>;
  if (status === 'idle') return <span className={cn(base, 'bg-surface-muted text-foreground-subtle', className)}>Waiting for admin to start</span>;
  if (status === 'ended') return <span className={cn(base, 'bg-accent-soft text-accent', className)}>Finished</span>;
  if (!secs) return <span className={cn(base, 'bg-danger/10 text-danger', className)}>Time’s up</span>;
  return (
    <span className={cn(base, 'bg-highlight/10 text-highlight', secs <= 10 && 'animate-pulse', className)}>
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-highlight opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-highlight" />
      </span>
      <FiClock className="h-3 w-3" aria-hidden />
      <span className="font-mono tabular-nums">
        {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
      </span>
    </span>
  );
}

export function StatTrio({
  joined,
  submitted,
  pending,
  size = 'md',
}: {
  joined: number;
  submitted: number;
  pending: number;
  size?: 'sm' | 'md';
}) {
  const items = [
    { label: 'Joined', value: joined, cls: 'text-foreground' },
    { label: 'Submitted', value: submitted, cls: 'text-accent' },
    { label: 'Pending', value: pending, cls: 'text-highlight' },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((it) => (
        <div key={it.label} className="rounded-xl border border-border bg-background/70 px-3 py-2">
          <motion.p
            key={it.value}
            initial={{ y: -6, opacity: 0.4 }}
            animate={{ y: 0, opacity: 1 }}
            className={cn('font-serif font-semibold leading-none tabular-nums', size === 'sm' ? 'text-[22px]' : 'text-[30px]', it.cls)}
          >
            {String(it.value).padStart(2, '0')}
          </motion.p>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">{it.label}</p>
        </div>
      ))}
    </div>
  );
}
