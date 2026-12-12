// src/components/fc-batch01/slides/layouts/activities/GoalLocal.tsx
'use client';

// Activity 3 form face — the presenter can demo the card here; the
// live version (students submit from phones) wraps this as the front face.

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiRefreshCw, FiStar } from 'react-icons/fi';
import type { ActivityGoalSlide } from '@/data/fc-batch01/types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { useIsPrint } from '../../primitives/DeckMode';
import { SmallButton } from './Activity1Slide';
import { cn } from '@/lib/utils';

/* ================================================================== */
/* Activity 3 — Map Your Research Goal                                 */
/* ================================================================== */

const STORE_KEY = 'fc-batch01:class-01:research-goal';

export function GoalLocal({
  slide,
  status,
  aside,
  extraButton,
  overlay,
}: {
  slide: ActivityGoalSlide;
  /** live status pill */
  status?: React.ReactNode;
  /** QR badge */
  aside?: React.ReactNode;
  /** e.g. "Show responses" — placed after Load example / Clear */
  extraButton?: React.ReactNode;
  /** modal layer over the whole slide (QR) */
  overlay?: React.ReactNode;
}) {
  const isPrint = useIsPrint();
  /* Restore answers the viewer typed earlier in this browser tab. */
  const [saved] = useState(readSavedGoal);
  const [values, setValues] = useState<Record<string, string>>(saved.values);
  const [name, setName] = useState(saved.name);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({ values, name }));
    } catch {
      /* ignore */
    }
  }, [values, name]);

  const data = isPrint ? slide.example : values;
  const filled = slide.fields.filter((f) => (data[f.key] ?? '').trim()).length;

  return (
    <SlideFrame noHeader bodyClassName="pt-11" overlay={overlay}>
      <ActivityHeader
        activity={slide.activity}
        title={slide.title}
        instruction={slide.instruction}
        minutes={slide.minutes}
        status={status}
        aside={aside}
      />

      <div className="mt-5 grid grid-cols-[1fr_420px] gap-6">
        {/* Questions */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {slide.fields.map((f, i) => (
            <Reveal key={f.key} delay={0.15 + i * 0.06}>
              <label className="block">
                <span className="text-[13px] font-semibold leading-snug text-foreground">
                  <span className="mr-1.5 font-mono text-[11px] text-accent">{i + 1}.</span>
                  {f.question}
                </span>
                {isPrint ? (
                  <span className="mt-1.5 block rounded-xl border border-border bg-surface px-3 py-2 text-[13.5px] text-foreground-muted">
                    {slide.example[f.key]}
                  </span>
                ) : (
                  <input
                    value={values[f.key] ?? ''}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3 py-2 text-[13.5px] text-foreground outline-none transition placeholder:text-foreground-subtle/70 focus:border-accent! focus:ring-2 focus:ring-accent/20"
                  />
                )}
              </label>
            </Reveal>
          ))}
          {!isPrint && (
            <div className="col-span-2 mt-1 flex items-center gap-2">
              <SmallButton onClick={() => setValues(slide.example)} icon={<FiStar />}>
                Load example
              </SmallButton>
              <SmallButton
                onClick={() => {
                  setValues({});
                  setName('');
                }}
                icon={<FiRefreshCw />}
              >
                Clear
              </SmallButton>
              {extraButton}
            </div>
          )}
        </div>

        {/* Live goal card */}
        <Reveal delay={0.3} from="right">
          <div className="relative h-[372px] overflow-hidden rounded-3xl bg-gradient-to-br from-accent to-teal-950 p-6 text-white shadow-xl">
            <div aria-hidden className="absolute -right-16 -top-16 h-48 w-48 rounded-full border-[18px] border-white/10!" />
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">My research goal card</p>
            {isPrint ? (
              <p className="mt-1 font-serif text-[22px]">Example researcher</p>
            ) : (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Type your name"
                className="mt-1 w-full border-b border-white/25! bg-transparent font-serif text-[22px] text-white outline-none placeholder:text-white/40 focus:border-white/70!"
              />
            )}

            <dl className="mt-4 space-y-2.5 text-[13.5px]">
              <GoalRow label="Field" value={data.area} />
              <GoalRow label="Problem" value={data.problem} />
              <GoalRow label="Why it matters" value={data.why} />
              <GoalRow label="Who benefits" value={data.who} />
              <GoalRow label="Skills to build" value={data.skills} />
              <GoalRow label="I want to achieve" value={data.achieve} />
            </dl>

            <div className="absolute inset-x-6 bottom-5">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                <motion.div
                  className="h-full rounded-full bg-amber-300"
                  animate={{ width: `${(filled / slide.fields.length) * 100}%` }}
                  initial={false}
                  transition={{ duration: 0.4 }}
                />
              </div>
              <p className="mt-1.5 text-[11.5px] text-white/70">
                {filled === slide.fields.length ? '🎉 Complete — take a screenshot!' : `${filled} of ${slide.fields.length} answered`}
              </p>
            </div>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.6}>
        <p className="mt-3 text-[13px] font-semibold text-highlight">Outcome: {slide.outcome}</p>
      </Reveal>
    </SlideFrame>
  );
}

function readSavedGoal(): { values: Record<string, string>; name: string } {
  if (typeof window === 'undefined') return { values: {}, name: '' };
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (!raw) return { values: {}, name: '' };
    const parsed = JSON.parse(raw) as { values?: Record<string, string>; name?: string };
    return { values: parsed.values ?? {}, name: parsed.name ?? '' };
  } catch {
    return { values: {}, name: '' };
  }
}

function GoalRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="grid grid-cols-[118px_1fr] gap-3">
      <dt className="text-white/60">{label}</dt>
      <dd className={cn('font-medium leading-snug', value?.trim() ? 'text-white' : 'text-white/30')}>
        {value?.trim() || '…'}
      </dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */
