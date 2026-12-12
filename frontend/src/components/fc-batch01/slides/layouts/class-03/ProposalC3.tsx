// src/components/fc-batch01/slides/layouts/class-03/ProposalC3.tsx
'use client';

// Hypothesis testing (Part 1) and the thesis-proposal layouts (Part 2):
// proposal structure, background & problem statement, objectives, timeline.

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiArrowRight, FiCheck, FiX } from 'react-icons/fi';
import type {
  C3HypothesisSlide,
  C3ObjectivesSlide,
  C3ProblemSlide,
  C3ProposalSlide,
  C3TimelineSlide,
} from '@/data/fc-batch01/class-03/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { cn } from '@/lib/utils';

const BRAND = { primary: '#3A5A78', secondary: '#C99589', support: '#333456' };

/* ------------------------------------------------------------------ */
/* Hypothesis testing — H0/H1, five steps and a p-value slider         */
/* ------------------------------------------------------------------ */

const ALPHA = 0.05;
const P_STEPS = [0.001, 0.01, 0.03, 0.049, 0.06, 0.1, 0.2, 0.4, 0.7];

export function C3Hypothesis({ slide }: { slide: C3HypothesisSlide }) {
  const [pi, setPi] = useState(2);
  const p = P_STEPS[pi];
  const reject = p < ALPHA;
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_420px] gap-5">
        <div className="flex flex-col gap-4">
          <Reveal>
            <p className="text-[17px] font-semibold">
              <span className="text-foreground-subtle">Question:</span> {slide.question}
            </p>
          </Reveal>
          <div className="grid grid-cols-2 gap-3">
            {[
              { k: 'H₀ · null', v: slide.h0, c: BRAND.support },
              { k: 'H₁ · alternative', v: slide.h1, c: BRAND.primary },
            ].map((h, i) => (
              <Reveal key={h.k} delay={0.1 + i * 0.12} from="scale">
                <div className="h-[118px] rounded-2xl p-4 text-white shadow-sm" style={{ background: h.c }}>
                  <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-white/70">{h.k}</p>
                  <p className="mt-1.5 text-[17px] font-semibold leading-snug">{h.v}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.35}>
            <ol className="flex items-center gap-1.5">
              {slide.steps.map((s, i) => (
                <li key={s} className="flex flex-1 items-center gap-1.5">
                  <span className="flex h-[62px] flex-1 flex-col justify-center rounded-xl border border-border bg-surface px-2.5 text-center shadow-sm">
                    <span className="text-[11px] font-bold text-accent">{i + 1}</span>
                    <span className="text-[13px] font-semibold leading-tight">{s}</span>
                  </span>
                  {i < slide.steps.length - 1 && <FiArrowRight className="h-4 w-4 shrink-0 text-foreground-subtle" />}
                </li>
              ))}
            </ol>
          </Reveal>
          <div className="grid grid-cols-2 gap-3">
            {slide.errors.map((e, i) => (
              <Reveal key={e.name} delay={0.5 + i * 0.1}>
                <div className="rounded-xl border border-border bg-surface-muted/70 px-4 py-2.5">
                  <p className="text-[14.5px] font-bold">{e.name}</p>
                  <p className="text-[13px] text-foreground-muted">{e.detail}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.25} from="right">
          <div className="flex h-[408px] flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Step 5 · Decide</p>
            <p className="mt-1 text-[13px] text-foreground-muted">Move the p-value. α = {ALPHA}</p>
            <div className="relative mt-8 h-7">
              <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full bg-surface-muted" />
              <div className="absolute left-0 top-1/2 h-3 -translate-y-1/2 rounded-l-full bg-[#3A5A78]/25" style={{ width: `${(3.5 / (P_STEPS.length - 1)) * 100}%` }} />
              <span className="absolute top-0 h-7 w-0.5 bg-[#333456]" style={{ left: `${(3.5 / (P_STEPS.length - 1)) * 100}%` }} />
              <motion.span
                className="pointer-events-none absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow-md"
                style={{ background: reject ? BRAND.primary : BRAND.secondary }}
                animate={{ left: `${(pi / (P_STEPS.length - 1)) * 100}%` }}
                transition={{ type: 'spring', stiffness: 300, damping: 26 }}
              />
              <input
                type="range"
                min={0}
                max={P_STEPS.length - 1}
                value={pi}
                onChange={(e) => setPi(Number(e.target.value))}
                aria-label="p-value"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-foreground-subtle">
              <span>0.001</span>
              <span className="font-bold text-[#333456]">α = 0.05</span>
              <span>0.7</span>
            </div>
            <motion.div
              key={reject ? 'r' : 'n'}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 rounded-2xl px-4 py-4 text-white"
              style={{ background: reject ? BRAND.primary : BRAND.secondary }}
            >
              <p className="font-mono text-[26px] font-bold">p = {p}</p>
              <p className="mt-1 text-[17px] font-bold">{reject ? 'p < α → Reject H₀' : 'p ≥ α → Do not reject H₀'}</p>
              <p className="text-[13px] text-white/85">{reject ? 'Evidence of a relationship' : 'Not enough evidence — this does not prove H₀'}</p>
            </motion.div>
            <p className="mt-auto text-[12.5px] leading-snug text-foreground-muted">{slide.note}</p>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.6}>
        <div className="mt-2 flex justify-end">
          <Sources sources={slide.sources} />
        </div>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Proposal structure — nine numbered sections                         */
/* ------------------------------------------------------------------ */

export function C3Proposal({ slide }: { slide: C3ProposalSlide }) {
  const [active, setActive] = useState<number | null>(null);
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-3 gap-3">
        {slide.sections.map((s, i) => {
          const on = active === i;
          const dim = active !== null && !on;
          return (
            <Reveal key={s.name} delay={0.05 + i * 0.06} from="scale">
              <button
                type="button"
                onClick={() => setActive(on ? null : i)}
                className={cn(
                  'flex h-[132px] w-full items-start gap-3 rounded-2xl border bg-surface p-4 text-left shadow-sm transition-all',
                  on ? 'scale-[1.03] !border-[#3A5A78] shadow-lg' : 'border-border',
                  dim && 'opacity-45',
                )}
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-sans text-[16px] font-bold text-white"
                  style={{ background: i === 5 ? BRAND.secondary : on ? BRAND.primary : BRAND.support }}
                >
                  {i + 1}
                </span>
                <span>
                  <span className="block text-[19px] font-bold leading-tight">{s.name}</span>
                  <span className="mt-1.5 block text-[15px] leading-snug text-foreground-muted">{s.purpose}</span>
                </span>
              </button>
            </Reveal>
          );
        })}
      </div>
      <Reveal delay={0.7}>
        <p className="mt-4 text-[14.5px] font-semibold text-highlight">{slide.note}</p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Background & problem statement — four moves                         */
/* ------------------------------------------------------------------ */

export function C3Problem({ slide }: { slide: C3ProblemSlide }) {
  const isPrint = useIsPrint();
  const [show, setShow] = useState(true);
  const visible = show || isPrint;
  const colors = [BRAND.support, BRAND.primary, BRAND.secondary, '#5E7F99'];
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-4 gap-3">
        {slide.steps.map((s, i) => (
          <Reveal key={s.name} delay={0.08 + i * 0.12} from="scale">
            <div className="relative flex h-[250px] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
              <div className="px-4 py-4 text-white" style={{ background: colors[i] }}>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">Move {i + 1}</p>
                <p className="font-sans text-[22px] font-bold">{s.name}</p>
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <p className="rounded-lg bg-surface-muted px-3 py-2 font-mono text-[14px]">{s.starter}</p>
                <motion.p
                  initial={false}
                  animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 6 }}
                  transition={{ delay: visible ? i * 0.15 : 0 }}
                  className="text-[15.5px] italic leading-snug text-foreground-muted"
                >
                  “{s.example}”
                </motion.p>
              </div>
              {i < slide.steps.length - 1 && (
                <FiArrowRight className="absolute -right-0.5 top-[30px] h-5 w-5 text-white/80" aria-hidden />
              )}
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.6}>
        <div className="mt-4 flex items-center justify-between gap-6">
          <p className="text-[14.5px] font-semibold text-highlight">{slide.tip}</p>
          {!isPrint && (
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="shrink-0 rounded-full border !border-[#3A5A78] px-4 py-1.5 text-[13px] font-semibold text-[#3A5A78] hover:bg-[#3A5A78]/10"
            >
              {show ? 'Hide example' : 'Show example'}
            </button>
          )}
        </div>
        <p className="mt-1.5 text-[11.5px] italic text-foreground-subtle">Example sentences are illustrative.</p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Research objectives — general → specific, SMART, verbs              */
/* ------------------------------------------------------------------ */

export function C3Objectives({ slide }: { slide: C3ObjectivesSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_360px] gap-5">
        <div>
          <Reveal>
            <div className="rounded-2xl p-5 text-white shadow-sm" style={{ background: BRAND.support }}>
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-white/70">General objective</p>
              <p className="mt-1 text-[18px] font-semibold leading-snug">{slide.general}</p>
            </div>
          </Reveal>
          <svg viewBox="0 0 600 34" className="h-[34px] w-full" preserveAspectRatio="none" aria-hidden>
            {[100, 300, 500].map((x, i) => (
              <motion.path key={x} d={`M300,0 L300,12 L${x},12 L${x},34`} fill="none" stroke={BRAND.secondary} strokeWidth="2.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3 + i * 0.1, duration: 0.5 }} />
            ))}
          </svg>
          <div className="grid grid-cols-3 gap-3">
            {slide.specific.map((s, i) => (
              <Reveal key={s} delay={0.5 + i * 0.12} from="scale">
                <div className="h-[132px] rounded-2xl border-2 bg-surface p-4 shadow-sm" style={{ borderColor: `${BRAND.secondary}88` }}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Specific {i + 1}</p>
                  <p className="mt-1 text-[15px] font-semibold leading-snug">{s}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Reveal delay={0.3} from="right">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Make each one SMART</p>
              <div className="mt-3 grid grid-cols-5 gap-1.5">
                {slide.smart.map((s, i) => (
                  <motion.div key={s.letter} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.08 }} className="text-center">
                    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl font-sans text-[20px] font-bold text-white" style={{ background: BRAND.primary }}>
                      {s.letter}
                    </span>
                    <span className="mt-1 block text-[10.5px] font-semibold leading-tight">{s.word}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.45} from="right">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[#3A5A78]">
                <FiCheck className="h-4 w-4" /> Use action verbs
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {slide.use.map((v) => (
                  <span key={v} className="rounded-full bg-[#3A5A78]/10 px-2.5 py-1 text-[13px] font-semibold text-[#3A5A78]">
                    {v}
                  </span>
                ))}
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[#B0574A]">
                <FiX className="h-4 w-4" /> Avoid vague verbs
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {slide.avoid.map((v) => (
                  <span key={v} className="rounded-full bg-[#B0574A]/10 px-2.5 py-1 text-[13px] font-semibold text-[#B0574A] line-through decoration-1">
                    {v}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
      <Reveal delay={0.8}>
        <p className="mt-3 text-[11.5px] italic text-foreground-subtle">Illustrative objectives for the ice-breaker problem.</p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Research timeline — simple Gantt chart                              */
/* ------------------------------------------------------------------ */

export function C3Timeline({ slide }: { slide: C3TimelineSlide }) {
  const n = slide.months.length;
  const colors = [BRAND.support, BRAND.primary, '#5E7F99', BRAND.primary, BRAND.support, '#5E7F99'];
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <div className="rounded-2xl border border-border bg-surface px-5 py-4 shadow-sm">
          <div className="grid grid-cols-[230px_1fr] items-center">
            <span />
            <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
              {slide.months.map((m) => (
                <span key={m} className="border-l border-border pb-2 text-center text-[13px] font-bold text-foreground-subtle">
                  {m}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            {slide.tasks.map((t, i) => (
              <div key={t.name} className="grid h-[40px] grid-cols-[230px_1fr] items-center">
                <span className="pr-3 text-[15px] font-semibold">{t.name}</span>
                <div className="relative h-full">
                  <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
                    {slide.months.map((m) => (
                      <span key={m} className="border-l border-border/60" />
                    ))}
                  </div>
                  {t.milestone ? (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.3 + i * 0.15 }}
                      className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-sm"
                      style={{ left: `${(((t.start + t.end) / 2) / n) * 100}%`, background: BRAND.secondary }}
                    />
                  ) : (
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ delay: 0.3 + i * 0.15, duration: 0.5 }}
                      className="absolute top-1/2 h-[24px] origin-left -translate-y-1/2 rounded-full"
                      style={{ left: `${(t.start / n) * 100}%`, width: `${((t.end - t.start) / n) * 100}%`, background: colors[i % colors.length] }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
      <Reveal delay={1.3}>
        <div className="mt-4 flex items-center justify-between gap-6">
          <div className="flex flex-wrap gap-2">
            {slide.tips.map((t) => (
              <span key={t} className="flex items-center gap-1.5 rounded-full bg-[#C99589]/20 px-3 py-1.5 text-[13.5px] font-semibold">
                <FiCheck className="h-3.5 w-3.5 text-[#3A5A78]" />
                {t}
              </span>
            ))}
          </div>
          <p className="text-[11.5px] italic text-foreground-subtle">{slide.footnote}</p>
        </div>
      </Reveal>
    </SlideFrame>
  );
}
