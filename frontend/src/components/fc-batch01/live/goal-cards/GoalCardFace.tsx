// src/components/fc-batch01/live/goal-cards/GoalCardFace.tsx
'use client';

import Image from 'next/image';
import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export const GOAL_ROWS: { key: string; label: string }[] = [
  { key: 'area', label: 'Field' },
  { key: 'problem', label: 'Problem' },
  { key: 'why', label: 'Why it matters' },
  { key: 'who', label: 'Who benefits' },
  { key: 'skills', label: 'Skills to build' },
  { key: 'achieve', label: 'I want to achieve' },
];

/** The research-goal card (front side). Used on phones, the slide and admin. */
export const GoalCardFace = forwardRef<
  HTMLDivElement,
  {
    name: string;
    values: Record<string, string>;
    size?: 'sm' | 'md' | 'lg';
    className?: string;
    footer?: string;
  }
>(function GoalCardFace({ name, values, size = 'md', className, footer }, ref) {
  const text = size === 'lg' ? 'text-[17px]' : size === 'md' ? 'text-[14px]' : 'text-[12.5px]';
  return (
    <div
      ref={ref}
      className={cn(
        'relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f766e] to-[#042f2e] text-white shadow-xl',
        size === 'lg' ? 'p-9' : size === 'md' ? 'p-6' : 'p-4',
        className,
      )}
    >
      <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full border-[20px] border-white/10!" />
      <div aria-hidden className="absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-white/[0.04]" />
      <div className="relative flex items-center justify-between gap-3">
        <p className={cn('font-bold uppercase tracking-[0.2em] text-white/70', size === 'lg' ? 'text-[13px]' : 'text-[11px]')}>
          My research goal card
        </p>
        <Image src="/RU_logo.png" alt="" width={size === 'lg' ? 34 : 24} height={size === 'lg' ? 34 : 24} className="rounded-md bg-white/90 p-0.5" />
      </div>
      <p className={cn('relative mt-1 font-serif font-semibold leading-tight', size === 'lg' ? 'text-[38px]' : size === 'md' ? 'text-[26px]' : 'text-[20px]')}>
        {name || '…'}
      </p>
      <dl className={cn('relative space-y-2.5', size === 'lg' ? 'mt-6' : 'mt-4', text)}>
        {GOAL_ROWS.map((r) => (
          <div key={r.key} className={cn('grid gap-3', size === 'lg' ? 'grid-cols-[180px_1fr]' : 'grid-cols-[112px_1fr]')}>
            <dt className="text-white/60">{r.label}</dt>
            <dd className={cn('font-medium leading-snug', values[r.key]?.trim() ? 'text-white' : 'text-white/30')}>
              {values[r.key]?.trim() || '…'}
            </dd>
          </div>
        ))}
      </dl>
      {footer && (
        <p className={cn('relative mt-5 border-t border-white/15! pt-3 text-white/60', size === 'lg' ? 'text-[13px]' : 'text-[11px]')}>
          {footer}
        </p>
      )}
    </div>
  );
});

/** Face-down card back — like a playing card. */
export function GoalCardBack({ n, seen, className }: { n: number; seen?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        'relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border-[3px] border-white! bg-gradient-to-br from-[#0f766e] via-[#115e59] to-[#042f2e] shadow-md',
        className,
      )}
    >
      <svg aria-hidden className="absolute inset-0 h-full w-full opacity-20" preserveAspectRatio="none" viewBox="0 0 100 60">
        <defs>
          <pattern id="fc-card-diamonds" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="4" height="4" fill="white" />
          </pattern>
        </defs>
        <rect width="100" height="60" fill="url(#fc-card-diamonds)" />
      </svg>
      <div className="absolute inset-[7px] rounded-xl border border-white/40!" />
      <div className="relative flex flex-col items-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow">
          <Image src="/RU_logo.png" alt="" width={28} height={28} />
        </span>
        <span className="mt-1 font-mono text-[13px] font-bold text-white/90">#{String(n).padStart(2, '0')}</span>
      </div>
      {seen && (
        <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-amber-300 shadow" title="Already opened" />
      )}
    </div>
  );
}
