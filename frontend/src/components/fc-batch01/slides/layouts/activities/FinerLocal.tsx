// src/components/fc-batch01/slides/layouts/activities/FinerLocal.tsx
'use client';

// Activity 2 offline mode — used when the live backend is not reachable
// and in the print/PDF view. (Moved unchanged from the first version.)

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiCheck, FiEye, FiX } from 'react-icons/fi';
import type { ActivityFinerSlide } from '@/data/fc-batch01/types';
import SlideFrame from '../../primitives/SlideFrame';
import ActivityHeader from '../../primitives/ActivityHeader';
import { useIsPrint } from '../../primitives/DeckMode';
import { SmallButton } from './Activity1Slide';
import { cn } from '@/lib/utils';

const LETTERS = ['F', 'I', 'N', 'E', 'R'] as const;
const WORDS: Record<(typeof LETTERS)[number], string> = {
  F: 'Feasible',
  I: 'Interesting',
  N: 'Novel',
  E: 'Ethical',
  R: 'Relevant',
};

export function FinerLocal({ slide }: { slide: ActivityFinerSlide }) {
  const isPrint = useIsPrint();
  const [active, setActive] = useState(0);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [shown, setShown] = useState(false);

  const cand = slide.candidates[active];

  const choose = (i: number) => {
    setActive(i);
    setTicks({});
    setShown(false);
  };

  if (isPrint) {
    return (
      <SlideFrame noHeader bodyClassName="pt-11">
        <ActivityHeader activity={slide.activity} badge={slide.badge} title={slide.title} instruction={slide.instruction} minutes={slide.minutes} />
        <div className="mt-5 space-y-3">
          {slide.candidates.map((c, i) => (
            <div key={c.question} className="grid grid-cols-[1fr_260px] items-center gap-5 rounded-2xl border border-border bg-surface p-4">
              <div>
                <p className="text-[15.5px] font-semibold leading-snug">
                  <span className="mr-2 font-mono text-[12px] text-foreground-subtle">Q{i + 1}</span>
                  {c.question}
                </p>
                <p className="mt-1 text-[13px] leading-snug text-foreground-muted">{c.verdict}</p>
              </div>
              <div className="flex justify-end gap-1.5">
                {LETTERS.map((l) => (
                  <LetterChip
                    key={l}
                    letter={l}
                    on={c.scores[l]}
                    verdict
                    conditional={c.conditional?.includes(l)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </SlideFrame>
    );
  }

  const score = LETTERS.filter((l) => cand.scores[l]).length;
  const matches = LETTERS.filter((l) => Boolean(ticks[l]) === cand.scores[l]).length;

  return (
    <SlideFrame noHeader bodyClassName="pt-11">
      <ActivityHeader activity={slide.activity} badge={slide.badge} title={slide.title} instruction={slide.instruction} minutes={slide.minutes} />

      <div className="mt-5 grid grid-cols-[300px_1fr] gap-6">
        {/* Question picker */}
        <div className="space-y-2.5">
          {slide.candidates.map((c, i) => (
            <button
              key={c.question}
              type="button"
              onClick={() => choose(i)}
              className={cn(
                'w-full rounded-2xl border p-3.5 text-left text-[14px] leading-snug transition-all',
                i === active
                  ? 'border-accent! bg-accent text-white shadow-md'
                  : 'border-border bg-surface text-foreground hover:border-accent/50!',
              )}
            >
              <span className={cn('mr-1.5 font-mono text-[11px]', i === active ? 'text-white/70' : 'text-foreground-subtle')}>
                Q{i + 1}
              </span>
              {c.question}
            </button>
          ))}
          <div className="rounded-2xl border border-dashed border-highlight/40! bg-highlight/5 p-3.5 text-[12.5px] leading-snug text-foreground-muted">
            <p className="font-bold text-highlight">How to play</p>
            <p className="mt-1">1 · Discuss for one minute</p>
            <p>2 · Tick the letters it passes</p>
            <p>3 · Reveal — then debate any mismatch</p>
          </div>
        </div>

        {/* Scoring board */}
        <div className="rounded-3xl border border-border bg-surface p-5 shadow-sm">
          <p className="font-serif text-[20px] leading-snug">“{cand.question}”</p>

          <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">
            Your group’s ticks
          </p>
          <div className="mt-2 grid grid-cols-5 gap-2.5">
            {LETTERS.map((l) => {
              const on = Boolean(ticks[l]);
              const agree = shown && on === cand.scores[l];
              return (
                <button
                  key={l}
                  type="button"
                  onClick={() => setTicks((t) => ({ ...t, [l]: !t[l] }))}
                  className={cn(
                    'relative flex flex-col items-center rounded-2xl border-2 py-2.5 transition-all',
                    on ? 'border-accent! bg-accent-soft' : 'border-border bg-background hover:border-accent/40!',
                  )}
                >
                  <span className={cn('font-serif text-[30px] font-bold leading-none', on ? 'text-accent' : 'text-foreground-subtle')}>
                    {l}
                  </span>
                  <span className="mt-1 text-[11.5px] font-semibold text-foreground-muted">{WORDS[l]}</span>
                  {shown && (
                    <span
                      className={cn(
                        'absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full text-white shadow',
                        agree ? 'bg-accent' : 'bg-highlight',
                      )}
                      title={agree ? 'Matches our verdict' : 'Different from our verdict'}
                    >
                      {agree ? <FiCheck className="h-3.5 w-3.5" /> : <FiX className="h-3.5 w-3.5" />}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {shown ? (
              <motion.div
                key="verdict"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-4 rounded-2xl bg-background/80 p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    {LETTERS.map((l) => (
                      <LetterChip
                    key={l}
                    letter={l}
                    on={cand.scores[l]}
                    verdict
                    conditional={cand.conditional?.includes(l)}
                  />
                    ))}
                  </div>
                  <span className="text-[13px] font-semibold text-foreground-muted">
                    Our verdict: {score}/5 · you matched {matches}/5
                  </span>
                </div>
                <p className="mt-2 text-[14.5px] leading-snug text-foreground">{cand.verdict}</p>
              </motion.div>
            ) : (
              <motion.div key="cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 flex justify-end">
                <SmallButton onClick={() => setShown(true)} icon={<FiEye />} primary>
                  Reveal our verdict
                </SmallButton>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </SlideFrame>
  );
}

function LetterChip({
  letter,
  on,
  verdict,
  conditional,
}: {
  letter: string;
  on: boolean;
  verdict?: boolean;
  conditional?: boolean;
}) {
  return (
    <span
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded-lg font-serif text-[16px] font-bold',
        conditional
          ? 'bg-highlight/10 text-highlight'
          : on
            ? 'bg-accent text-white'
            : verdict
              ? 'bg-danger/10 text-danger line-through'
              : 'bg-surface-muted text-foreground-subtle',
      )}
    >
      {letter}
    </span>
  );
}
