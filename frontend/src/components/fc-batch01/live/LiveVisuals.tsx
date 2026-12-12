// src/components/fc-batch01/live/LiveVisuals.tsx
'use client';

// Percent-only visualisations shared by the slide, the response card,
// the student page and the admin panel. Nothing here shows raw counts.

import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export const LIVE_COLORS = ['#0f766e', '#d97706', '#4f46e5', '#e11d48', '#0284c7', '#7c3aed'];

type Opt = { id: string; label: string };

/* ------------------------------------------------------------------ */
/* Boxes that fill from the bottom (Research experience)               */
/* ------------------------------------------------------------------ */

export function FillBoxes({
  options,
  percents,
  size = 'md',
  animate = true,
}: {
  options: Opt[];
  percents?: Record<string, number>;
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
}) {
  const reduce = useReducedMotion();
  const h = size === 'sm' ? 'h-[72px]' : size === 'md' ? 'h-[112px]' : 'h-[150px]';
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {options.map((o, i) => {
        const pct = percents?.[o.id] ?? 0;
        const color = LIVE_COLORS[i % LIVE_COLORS.length];
        return (
          <div
            key={o.id}
            className={cn('relative overflow-hidden rounded-xl border bg-surface', h)}
            style={{ borderColor: `${color}55` }}
          >
            <motion.div
              aria-hidden
              className="absolute inset-x-0 bottom-0"
              style={{ background: `${color}2e` }}
              initial={animate && !reduce ? { height: 0 } : false}
              animate={{ height: `${pct}%` }}
              transition={{ type: 'spring', stiffness: 70, damping: 18 }}
            >
              <div className="h-[3px] w-full" style={{ background: color }} />
            </motion.div>
            <div className="relative flex h-full flex-col items-center justify-center px-2 text-center">
              <span
                className={cn(
                  'font-serif font-semibold leading-none tabular-nums',
                  size === 'sm' ? 'text-[20px]' : size === 'md' ? 'text-[28px]' : 'text-[36px]',
                )}
                style={{ color }}
              >
                {pct}%
              </span>
              <span
                className={cn(
                  'mt-1 font-medium leading-tight text-foreground',
                  size === 'sm' ? 'text-[12.5px]' : size === 'md' ? 'text-[14.5px]' : 'text-[16px]',
                )}
              >
                {o.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Horizontal bar chart (Interests)                                    */
/* ------------------------------------------------------------------ */

export function PercentBars({
  options,
  percents,
  size = 'md',
  columns = 1,
  animate = true,
}: {
  options: Opt[];
  percents?: Record<string, number>;
  size?: 'sm' | 'md';
  columns?: 1 | 2;
  animate?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <div className={cn('grid gap-x-5', columns === 2 ? 'grid-cols-2' : 'grid-cols-1', size === 'sm' ? 'gap-y-2' : 'gap-y-3')}>
      {options.map((o, i) => {
        const pct = percents?.[o.id] ?? 0;
        const color = LIVE_COLORS[i % LIVE_COLORS.length];
        return (
          <div key={o.id}>
            <div className="flex items-baseline justify-between gap-2">
              <span className={cn('font-medium text-foreground', size === 'sm' ? 'text-[12.5px]' : 'text-[15px]')}>
                {o.label}
              </span>
              <span
                className={cn('font-mono font-semibold tabular-nums', size === 'sm' ? 'text-[12px]' : 'text-[15px]')}
                style={{ color }}
              >
                {pct}%
              </span>
            </div>
            <div
              className={cn('mt-1 overflow-hidden rounded-full', size === 'sm' ? 'h-2' : 'h-3.5')}
              style={{ background: `${color}1f` }}
            >
              <motion.div
                className="h-full rounded-full"
                style={{ background: color }}
                initial={animate && !reduce ? { width: 0 } : false}
                animate={{ width: `${pct}%` }}
                transition={{ type: 'spring', stiffness: 70, damping: 18 }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Word cloud                                                          */
/* ------------------------------------------------------------------ */

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function WordCloud({
  words,
  minSize = 14,
  maxSize = 46,
  empty = 'Words will appear here as answers arrive…',
}: {
  words: { text: string; weight: number }[];
  minSize?: number;
  maxSize?: number;
  empty?: string;
}) {
  if (!words.length) {
    return (
      <div className="flex h-full min-h-[120px] items-center justify-center text-center text-[14px] italic text-foreground-subtle">
        {empty}
      </div>
    );
  }
  // big words in the middle, small ones around them
  const sorted = [...words].sort((a, b) => b.weight - a.weight);
  const arranged: typeof words = [];
  sorted.forEach((w, i) => (i % 2 ? arranged.push(w) : arranged.unshift(w)));

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2">
      {arranged.map((w) => {
        const color = LIVE_COLORS[hash(w.text) % LIVE_COLORS.length];
        const size = Math.round(minSize + (maxSize - minSize) * Math.sqrt(w.weight));
        return (
          <motion.span
            key={w.text}
            layout
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="font-serif font-semibold leading-tight"
            style={{ color, fontSize: size, opacity: 0.55 + 0.45 * w.weight }}
          >
            {w.text}
          </motion.span>
        );
      })}
    </div>
  );
}
