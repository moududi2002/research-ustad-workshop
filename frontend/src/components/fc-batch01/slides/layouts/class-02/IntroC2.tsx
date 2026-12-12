// src/components/fc-batch01/slides/layouts/class-02/IntroC2.tsx
'use client';

// Session 02 · outcomes, the interest→question chain, research areas
// and the narrowing funnel.

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertTriangle, FiArrowRight, FiCheck, FiChevronDown, FiPlay, FiRotateCcw } from 'react-icons/fi';
import type {
  C2AreasSlide,
  C2FunnelSlide,
  C2JourneySlide,
  C2OutcomesSlide,
} from '@/data/fc-batch01/class-02/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Icon from '../../primitives/Icon';
import { useIsPrint } from '../../primitives/DeckMode';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Learning outcomes — four parts                                      */
/* ------------------------------------------------------------------ */

export function C2Outcomes({ slide }: { slide: C2OutcomesSlide }) {
  const starts = slide.parts.map((_, i) =>
    slide.parts.slice(0, i).reduce((sum, p) => sum + p.topics.length, 0),
  );
  return (
    <SlideFrame
      eyebrow={slide.eyebrow}
      title={slide.title}
      aside={
        <Reveal delay={0.1} from="right">
          <p className="max-w-[280px] pb-1 text-right text-[14px] leading-relaxed text-foreground-subtle">{slide.intro}</p>
        </Reveal>
      }
    >
      <div className="relative grid grid-cols-4 gap-3.5">
        {/* connecting line */}
        <div aria-hidden className="absolute left-[6%] right-[6%] top-[30px] h-0.5 bg-gradient-to-r from-accent/10 via-accent/40 to-accent/10" />
        {slide.parts.map((p, i) => (
          <Reveal key={p.title} delay={0.12 + i * 0.12} className="relative">
            <div className="flex justify-center">
              <span className="relative z-10 flex h-[60px] w-[60px] items-center justify-center rounded-2xl bg-accent text-white shadow-md">
                <Icon name={p.icon} className="h-6 w-6" />
              </span>
            </div>
            <div className={cn('mt-3 rounded-2xl border border-border bg-surface p-4 shadow-sm', slide.parts.some((x) => x.topics.length > 5) ? 'h-[364px]' : 'h-[320px]')}>
              <p className="text-center font-mono text-[11.5px] font-bold uppercase tracking-[0.2em] text-highlight">{p.part}</p>
              <h3 className="mt-1 text-center font-sans text-[17px] font-bold leading-snug">{p.title}</h3>
              <ol className="mt-3 space-y-2">
                {p.topics.map((t, j) => (
                  <li key={t} className="flex items-start gap-2.5 rounded-xl bg-surface-muted/60 px-3 py-2">
                    <span className="mt-px font-mono text-[12px] font-bold text-accent">
                      {String(starts[i] + j + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[13.5px] leading-snug text-foreground-muted">{t}</span>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.7}>
        <p className="mt-5 text-center text-[13px] font-medium uppercase tracking-[0.18em] text-highlight">{slide.footer}</p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Interest → … → research questions (animated chain)                  */
/* ------------------------------------------------------------------ */

export function C2Journey({ slide }: { slide: C2JourneySlide }) {
  const isPrint = useIsPrint();
  const total = slide.chain.length;
  const [step, setStep] = useState(isPrint ? total : 0);
  const [playing, setPlaying] = useState(!isPrint);

  useEffect(() => {
    if (!playing) return;
    if (step >= total) {
      const t = setTimeout(() => setPlaying(false), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep((s) => s + 1), step === 0 ? 150 : 900);
    return () => clearTimeout(t);
  }, [playing, step, total]);

  const shown = isPrint ? total : step;

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <p className="max-w-[900px] text-[17px] leading-relaxed text-foreground-muted">{slide.intro}</p>
      </Reveal>

      <div className="mt-5 grid grid-cols-2 gap-4">
        {[
          { h: 'Topic selection helps us to…', items: slide.topicSelection, icon: 'compass' as const },
          { h: 'A literature review helps us to…', items: slide.literatureReview, icon: 'book' as const },
        ].map((col, ci) => (
          <Reveal key={col.h} delay={0.12 + ci * 0.1} from={ci ? 'right' : 'left'}>
            <div className="h-[200px] rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <h3 className="flex items-center gap-2.5 font-sans text-[17px] font-bold">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <Icon name={col.icon} className="h-4 w-4" />
                </span>
                {col.h}
              </h3>
              <ul className="mt-3 grid grid-cols-1 gap-1.5">
                {col.items.map((t) => (
                  <li key={t} className="flex items-start gap-2 text-[14.5px] leading-snug text-foreground-muted">
                    <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.35}>
        <div className="mt-4 rounded-2xl border border-accent/25! bg-accent-soft/40 px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-accent">The connection</p>
            {!isPrint && (
              <button
                type="button"
                onClick={() => {
                  if (playing) return;
                  setStep(0);
                  setPlaying(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-accent-hover"
              >
                {step >= total ? <FiRotateCcw className="h-3.5 w-3.5" /> : <FiPlay className="h-3.5 w-3.5" />}
                {step >= total ? 'Replay' : 'Play'}
              </button>
            )}
          </div>
          <div className="mt-3 flex items-stretch">
            {slide.chain.map((c, i) => {
              const on = i < shown;
              return (
                <div key={c.label} className="flex flex-1 items-center">
                  <motion.button
                    type="button"
                    disabled={isPrint}
                    onClick={() => {
                      setPlaying(false);
                      setStep(i + 1);
                    }}
                    initial={false}
                    animate={{ opacity: on ? 1 : 0.35, y: on ? 0 : 6, scale: i === shown - 1 && playing ? 1.06 : 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    className={cn(
                      'flex h-[86px] flex-1 flex-col justify-center rounded-xl border px-2.5 text-center',
                      on ? 'border-accent! bg-surface shadow-sm' : 'border-dashed border-border bg-transparent',
                    )}
                  >
                    <span className={cn('font-sans text-[14px] font-bold leading-tight', on ? 'text-accent' : 'text-foreground-subtle')}>
                      {c.label}
                    </span>
                    <span className="mt-1 text-[11.5px] leading-snug text-foreground-subtle">{c.hint}</span>
                  </motion.button>
                  {i < total - 1 && (
                    <motion.span
                      initial={false}
                      animate={{ opacity: i < shown - 1 ? 1 : 0.25, x: i < shown - 1 ? 0 : -4 }}
                      className="px-1 text-accent"
                    >
                      <FiArrowRight className="h-4 w-4" />
                    </motion.span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Research areas                                                      */
/* ------------------------------------------------------------------ */

export function C2Areas({ slide }: { slide: C2AreasSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <p className="text-[17px] text-foreground-muted">
          <span className="font-semibold text-foreground">Definition — </span>
          {slide.definition}
        </p>
      </Reveal>
      <div className="mt-4 grid grid-cols-[1fr_330px] gap-5">
        <div className="grid grid-cols-5 gap-3">
          {slide.areas.map((a, i) => (
            <Reveal key={a.field} delay={0.1 + i * 0.08} from="scale">
              <div className="group flex h-[330px] flex-col rounded-2xl border border-border bg-surface p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-accent/50! hover:shadow-md">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                  <Icon name={a.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-3 font-sans text-[16px] font-bold leading-snug">{a.field}</h3>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">Broad area</p>
                <ul className="mt-auto space-y-1.5">
                  {a.examples.map((e) => (
                    <li key={e} className="rounded-lg border border-border/80 bg-background px-2.5 py-1.5 text-[12.5px] font-medium text-foreground-muted">
                      {e}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.4} from="right">
          <div className="h-[330px] rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <h3 className="font-sans text-[16px] font-bold">How to identify your area</h3>
            <ol className="mt-3 space-y-2.5">
              {slide.steps.map((s, i) => (
                <li key={s} className="flex items-start gap-3 text-[14px] leading-snug text-foreground-muted">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white">
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.7}>
        <p className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-highlight/10 py-2.5 text-[15px] font-semibold text-highlight">
          <FiAlertTriangle className="h-4 w-4" aria-hidden /> Remember: {slide.remember}
        </p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Narrowing funnel (click to step down)                               */
/* ------------------------------------------------------------------ */

const FUNNEL_W = ['100%', '86%', '72%', '58%'];

export function C2Funnel({ slide }: { slide: C2FunnelSlide }) {
  const isPrint = useIsPrint();
  const [tab, setTab] = useState(0);
  const [level, setLevel] = useState(isPrint ? 4 : 1);
  const ex = slide.examples[tab];
  const shown = isPrint ? ex.levels.length : level;

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <p className="max-w-[1000px] text-[16.5px] text-foreground-muted">
          <span className="font-semibold text-foreground">Research problem — </span>
          {slide.definition}
        </p>
      </Reveal>

      <div className="mt-4 grid grid-cols-[1fr_360px] gap-6">
        <div>
          {!isPrint && (
            <div className="mb-3 flex items-center gap-2">
              {slide.examples.map((e, i) => (
                <button
                  key={e.tab}
                  type="button"
                  onClick={() => {
                    setTab(i);
                    setLevel(1);
                  }}
                  className={cn(
                    'rounded-full border px-3.5 py-1 text-[12.5px] font-semibold transition-colors',
                    tab === i ? 'border-accent! bg-accent text-white' : 'border-border text-foreground-muted hover:border-accent!',
                  )}
                >
                  Example · {e.tab}
                </button>
              ))}
              <span className="ml-auto text-[12px] text-foreground-subtle">Click the funnel to narrow down</span>
            </div>
          )}
          <button
            type="button"
            disabled={isPrint}
            onClick={() => setLevel((l) => (l >= ex.levels.length ? 1 : l + 1))}
            className="flex w-full flex-col items-center gap-1.5"
            aria-label="Show next level"
          >
            {ex.levels.map((lv, i) => {
              const on = i < shown;
              return (
                <motion.div
                  key={`${tab}-${lv.label}`}
                  initial={false}
                  animate={{ opacity: on ? 1 : 0.18 }}
                  transition={{ duration: 0.35 }}
                  style={{ width: FUNNEL_W[i] }}
                  className={cn(
                    'relative rounded-xl px-5 py-3 text-left',
                    i === ex.levels.length - 1 ? 'bg-accent text-white shadow-md' : on ? 'bg-accent-soft' : 'bg-surface-muted',
                  )}
                >
                  <p
                    className={cn(
                      'text-[11px] font-bold uppercase tracking-[0.18em]',
                      i === ex.levels.length - 1 ? 'text-white/80' : 'text-accent',
                    )}
                  >
                    {lv.label}
                  </p>
                  <AnimatePresence mode="wait">
                    {on ? (
                      <motion.p
                        key="t"
                        initial={isPrint ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn('text-[16px] font-semibold leading-snug', i === ex.levels.length - 1 ? 'text-white' : 'text-foreground')}
                      >
                        {lv.text}
                      </motion.p>
                    ) : (
                      <p key="q" className="text-[16px] font-semibold text-foreground-subtle">?</p>
                    )}
                  </AnimatePresence>
                  {i < ex.levels.length - 1 && on && i < shown - 1 && (
                    <FiChevronDown className="absolute -bottom-3 left-1/2 z-10 h-5 w-5 -translate-x-1/2 rounded-full bg-background text-accent" />
                  )}
                </motion.div>
              );
            })}
          </button>
        </div>

        <Reveal delay={0.3} from="right">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <h3 className="font-sans text-[16px] font-bold">A good research problem should…</h3>
            <ul className="mt-3 space-y-2">
              {slide.criteria.map((c) => (
                <li key={c} className="flex items-start gap-2 text-[14px] leading-snug text-foreground-muted">
                  <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden /> {c}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-3 rounded-2xl border border-highlight/40! bg-highlight/[0.07] p-4">
            <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em] text-highlight">
              <FiAlertTriangle className="h-3.5 w-3.5" aria-hidden /> Important
            </p>
            <p className="mt-1 text-[14.5px] font-semibold leading-snug text-foreground">{slide.important}</p>
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}
