// src/components/fc-batch01/slides/primitives/ActivityHeader.tsx
'use client';

import { FiClock, FiUsers } from 'react-icons/fi';
import Reveal from './Reveal';

/** Shared header used by all three in-class activities. */
export default function ActivityHeader({
  activity,
  title,
  instruction,
  minutes,
  status,
  aside,
  of = 3,
  badge,
}: {
  activity: number;
  title: string;
  instruction: string;
  minutes: number;
  /** live status pill shown next to the activity badge */
  status?: React.ReactNode;
  /** e.g. the QR badge, shown left of the minutes box */
  aside?: React.ReactNode;
  /** number of activities in this class (badge “Activity 01 of 03”) */
  of?: number;
  /** replaces the “Activity 01 of 03” badge text, e.g. “Ice-breaker” */
  badge?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-10">
      <div className="min-w-0">
        <Reveal from="left" className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full bg-highlight/10 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.18em] text-highlight">
            <FiUsers className="h-3.5 w-3.5" aria-hidden />
            {badge ?? `Activity ${String(activity).padStart(2, '0')} of ${String(of).padStart(2, '0')}`}
          </span>
          {status}
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-3 font-serif text-[40px] font-medium leading-tight tracking-tight">
            {title}
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-2 max-w-[820px] text-[16px] leading-relaxed text-foreground-muted">
            {instruction}
          </p>
        </Reveal>
      </div>
      <Reveal delay={0.15} from="scale" className="flex shrink-0 items-start gap-3">
        {aside}
        <div className="flex h-[92px] w-[92px] shrink-0 flex-col items-center justify-center rounded-2xl border border-highlight/30! bg-surface text-highlight shadow-sm">
          <FiClock className="h-5 w-5" aria-hidden />
          <span className="mt-1 font-mono text-[22px] font-semibold leading-none">
            {minutes}
          </span>
          <span className="text-[11px] uppercase tracking-wider">min</span>
        </div>
      </Reveal>
    </div>
  );
}
