// frontend/src/components/class/shared/Countdown.tsx
//
// Days / hours / minutes / seconds until a time. `nowMs` comes from useServerClock.

'use client';

import { splitDuration } from '@/lib/class/classTime';

export default function Countdown({
  targetIso,
  nowMs,
  tone = 'dark',
}: {
  targetIso: string;
  nowMs: number;
  tone?: 'dark' | 'light';
}) {
  const left = new Date(targetIso).getTime() - nowMs;
  const { days, hours, minutes, seconds } = splitDuration(left);

  const cells: [number, string][] = [
    [days, 'Days'],
    [hours, 'Hours'],
    [minutes, 'Min'],
    [seconds, 'Sec'],
  ];

  const box =
    tone === 'dark'
      ? 'bg-white/10 text-white'
      : 'bg-[#F5F8FB] text-[#263D55]';

  return (
    <div className="flex gap-2 sm:gap-3" role="timer" aria-live="off">
      {cells.map(([value, label]) => (
        <div key={label} className={`min-w-[3.6rem] rounded-xl px-3 py-2.5 text-center ${box}`}>
          <p className="font-display text-xl font-extrabold tabular-nums sm:text-2xl">
            {String(value).padStart(2, '0')}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-widest opacity-70">{label}</p>
        </div>
      ))}
    </div>
  );
}