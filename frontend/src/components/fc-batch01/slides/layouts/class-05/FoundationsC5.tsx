// src/components/fc-batch01/slides/layouts/class-05/FoundationsC5.tsx
'use client';

// Part 1 — AI in research: the landscape, responsible use, AI assistants
// and prompt engineering (five-part anatomy + refinement loop).

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertTriangle, FiCheck, FiChevronRight, FiPlay, FiRotateCw, FiX } from 'react-icons/fi';
import type { C5AssistantsSlide, C5LandscapeSlide, C5PromptSlide, C5ResponsibleSlide } from '@/data/fc-batch01/class-05/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { SmallButton } from '../activities/Activity1Slide';
import { C5, C5Glyph, CardLabel, CopyButton, ToolCard } from './C5Kit';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Landscape — 8 areas + traditional vs AI-assisted pipeline           */
/* ------------------------------------------------------------------ */

export function C5Landscape({ slide }: { slide: C5LandscapeSlide }) {
  const isPrint = useIsPrint();
  const [run, setRun] = useState(0);
  const extra = new Set(slide.assisted.filter((s) => !slide.traditional.includes(s)));

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-4 gap-3">
        {slide.areas.map((a, i) => (
          <Reveal key={a.name} delay={0.08 + i * 0.06} from="scale">
            <div className="flex h-[66px] items-center gap-3 rounded-2xl border border-border bg-surface px-3.5 shadow-sm">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: i % 2 ? C5.secondary : C5.primary }}>
                <C5Glyph name={a.icon} className="h-5 w-5" />
              </span>
              <span className="text-[15.5px] font-semibold leading-tight">{a.name}</span>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.6}>
        <div className="mt-4 rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <CardLabel>Two ways to work</CardLabel>
            {!isPrint && (
              <SmallButton onClick={() => setRun((r) => r + 1)} icon={<FiPlay />}>
                Play
              </SmallButton>
            )}
          </div>
          {(
            [
              ['Traditional', slide.traditional, false],
              ['AI-assisted', slide.assisted, true],
            ] as const
          ).map(([name, steps, ai]) => (
            <div key={name} className="mt-3 flex items-center gap-3">
              <span className={cn('w-[118px] shrink-0 text-[13px] font-bold uppercase tracking-wider', ai ? 'text-accent' : 'text-foreground-subtle')}>{name}</span>
              <div className="flex flex-1 items-center">
                {steps.map((s, i) => {
                  const isExtra = ai && extra.has(s);
                  return (
                    <div key={`${run}-${s}`} className="flex flex-1 items-center">
                      <motion.span
                        initial={isPrint ? false : { opacity: 0.25, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: (ai ? 0.25 : 0) + i * 0.28, duration: 0.35 }}
                        className={cn(
                          'flex h-[46px] flex-1 items-center justify-center rounded-xl px-2 text-[15px] font-semibold',
                          isExtra ? 'text-white shadow-md' : ai ? 'bg-accent-soft text-accent' : 'bg-surface-muted text-foreground-muted',
                        )}
                        style={isExtra ? { background: s === 'Verify' ? C5.good : C5.secondary } : undefined}
                      >
                        {s === 'Verify' && <FiCheck className="mr-1.5 h-4 w-4" />}
                        {s}
                      </motion.span>
                      {i < steps.length - 1 && <FiChevronRight className="mx-1 h-4 w-4 shrink-0 text-foreground-subtle" />}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="mt-3 text-[12.5px] text-foreground-subtle">
            New in the AI-assisted workflow: <b className="text-[#C99589]">Explore</b> at the start and <b className="text-[#2F7D62]">Verify</b> at the end.
          </p>
        </div>
      </Reveal>

      <Reveal delay={0.9}>
        <p className="mt-4 rounded-2xl px-5 py-3 text-center font-serif text-[21px] text-white" style={{ background: C5.support }}>
          {slide.note}
        </p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Responsible use                                                     */
/* ------------------------------------------------------------------ */

export function C5Responsible({ slide }: { slide: C5ResponsibleSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_1fr_1.15fr] gap-4">
        <Reveal delay={0.1} from="up">
          <div className="h-[262px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <CardLabel tone="good">AI can help you</CardLabel>
            <ul className="mt-2.5 space-y-1.5">
              {slide.can.map((c) => (
                <li key={c} className="flex items-start gap-2 text-[14.5px] leading-snug">
                  <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2F7D62]" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.2} from="up">
          <div className="h-[262px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <CardLabel tone="bad">Be careful about</CardLabel>
            <ul className="mt-2.5 space-y-1.5">
              {slide.careful.map((c) => (
                <li key={c} className="flex items-start gap-2 text-[14.5px] leading-snug">
                  <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B0574A]" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.3} from="up">
          <div className="flex h-[262px] flex-col rounded-2xl p-4 text-white shadow-sm" style={{ background: C5.primary }}>
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-white/70">Five rules</p>
            <ol className="mt-2.5 space-y-1.5">
              {slide.rules.map((r, i) => (
                <li key={r} className="flex items-start gap-2.5 text-[14.5px] leading-snug">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 font-mono text-[11px] font-bold">{i + 1}</span>
                  {r}
                </li>
              ))}
            </ol>
            <p className="mt-auto rounded-xl bg-white/12 px-3 py-2 text-[13px] font-semibold">{slide.remember}</p>
          </div>
        </Reveal>
      </div>

      <div className="mt-4 grid grid-cols-[1.25fr_1fr] gap-4">
        <Reveal delay={0.45} from="left">
          <div className="h-[178px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <CardLabel>Why verify? Fabricated references</CardLabel>
            <div className="mt-3 space-y-2.5">
              {(
                [
                  ['GPT-3.5', slide.stat.gpt35, C5.bad],
                  ['GPT-4', slide.stat.gpt4, C5.secondary],
                ] as const
              ).map(([m, v, col], i) => (
                <div key={m} className="flex items-center gap-3">
                  <span className="w-[64px] shrink-0 text-[13px] font-semibold">{m}</span>
                  <div className="relative h-[26px] flex-1 overflow-hidden rounded-lg bg-surface-muted">
                    <motion.span
                      className="absolute inset-y-0 left-0 rounded-lg"
                      style={{ background: col }}
                      initial={{ width: 0 }}
                      animate={{ width: `${v}%` }}
                      transition={{ delay: 0.7 + i * 0.25, duration: 0.9, ease: 'easeOut' }}
                    />
                  </div>
                  <span className="w-[48px] text-right font-serif text-[24px] font-semibold leading-none">{v}%</span>
                </div>
              ))}
            </div>
            <p className="mt-2.5 text-[12.5px] leading-snug text-foreground-muted">{slide.stat.label}</p>
            <Sources sources={[slide.stat.source]} className="mt-1" />
          </div>
        </Reveal>
        <Reveal delay={0.55} from="right">
          <div className="h-[178px] space-y-2">
            {slide.policies.map((p) => (
              <div key={p.who} className="rounded-2xl border border-border bg-surface px-4 py-2.5 shadow-sm">
                <p className="text-[13px] font-bold text-accent">{p.who}</p>
                <p className="text-[13.5px] leading-snug">{p.rule}</p>
                <Sources sources={[p.source]} className="mt-0.5" />
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* AI assistants — tools, uses, comparison criteria                     */
/* ------------------------------------------------------------------ */

export function C5Assistants({ slide }: { slide: C5AssistantsSlide }) {
  const isPrint = useIsPrint();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[330px_1fr_1fr] gap-4">
        <div className="space-y-3">
          {slide.tools.map((t, i) => (
            <Reveal key={t.name} delay={0.1 + i * 0.1} from="left">
              <ToolCard tool={t} className="h-[124px]" />
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.3}>
          <div className="h-[396px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <CardLabel>Use them to…</CardLabel>
            <ul className="mt-3 space-y-2.5">
              {slide.uses.map((u, i) => (
                <motion.li
                  key={u}
                  initial={isPrint ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.08 }}
                  className="flex items-start gap-2.5 rounded-xl bg-surface-muted/70 px-3 py-2 text-[14.5px] leading-snug"
                >
                  <span className="font-mono text-[12px] font-bold text-accent">{String(i + 1).padStart(2, '0')}</span>
                  {u}
                </motion.li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.4} from="right">
          <div className="flex h-[396px] flex-col rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <CardLabel>Compare the answers on</CardLabel>
            <ul className="mt-3 space-y-1.5">
              {slide.criteria.map((c, i) => {
                const on = isPrint || open === i;
                return (
                  <li key={c.name}>
                    <button
                      type="button"
                      disabled={isPrint}
                      onClick={() => setOpen(on ? null : i)}
                      className={cn('w-full rounded-xl border px-3 py-2 text-left transition-colors', on ? 'border-accent! bg-accent-soft/60' : 'border-border hover:bg-surface-muted')}
                    >
                      <span className="flex items-center justify-between text-[14.5px] font-semibold">
                        {c.name}
                        <FiChevronRight className={cn('h-4 w-4 text-foreground-subtle transition-transform', on && 'rotate-90')} />
                      </span>
                      <AnimatePresence initial={false}>
                        {on && (
                          <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="block overflow-hidden">
                            <span className="block pt-1 text-[12.5px] leading-snug text-foreground-muted">{c.check}</span>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-auto rounded-xl px-3 py-2 text-[13px] font-semibold leading-snug text-white" style={{ background: C5.support }}>
              {slide.tip}
            </p>
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Prompt engineering — anatomy + weak vs improved + refinement loop    */
/* ------------------------------------------------------------------ */

export const PART_COLORS: Record<string, string> = {
  role: '#3A5A78',
  context: '#5E7F99',
  task: '#C99589',
  constraints: '#B0574A',
  format: '#2F7D62',
};

export function C5Prompt({ slide }: { slide: C5PromptSlide }) {
  const isPrint = useIsPrint();
  const [improved, setImproved] = useState(true);
  const [loopAt, setLoopAt] = useState(0);
  const show = improved || isPrint;
  const fullPrompt = slide.improved.map((s) => s.text).join(' ');
  const R = 92;

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-5 gap-2.5">
        {slide.parts.map((p, i) => (
          <Reveal key={p.id} delay={0.08 + i * 0.07} from="up">
            <div className="h-[78px] rounded-xl border-t-4 border-border bg-surface px-3 py-2 shadow-sm" style={{ borderTopColor: PART_COLORS[p.id] }}>
              <p className="text-[15.5px] font-bold" style={{ color: PART_COLORS[p.id] }}>
                {i + 1}. {p.name}
              </p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-foreground-muted">{p.question}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-[1fr_300px] gap-4">
        <Reveal delay={0.45}>
          <div className="h-[338px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex rounded-full bg-surface-muted p-1 text-[13px] font-semibold">
                {(['Weak', 'Improved'] as const).map((k) => {
                  const active = (k === 'Improved') === show;
                  return (
                    <button
                      key={k}
                      type="button"
                      disabled={isPrint}
                      onClick={() => setImproved(k === 'Improved')}
                      className={cn('rounded-full px-4 py-1.5 transition-colors', active ? (k === 'Weak' ? 'bg-[#B0574A] text-white' : 'bg-[#2F7D62] text-white') : 'text-foreground-muted')}
                    >
                      {k} prompt
                    </button>
                  );
                })}
              </div>
              {show && !isPrint && <CopyButton text={fullPrompt} label="Copy prompt" />}
            </div>
            <AnimatePresence mode="wait">
              {show ? (
                <motion.div key="good" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 space-y-1.5">
                  {slide.improved.map((seg, i) => (
                    <motion.p
                      key={seg.part}
                      initial={isPrint ? false : { opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.12 }}
                      className="flex items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] leading-snug"
                      style={{ background: `${PART_COLORS[seg.part]}14` }}
                    >
                      <span className="mt-0.5 w-[112px] shrink-0 rounded px-1.5 py-0.5 text-center text-[10px] font-bold uppercase tracking-wide text-white" style={{ background: PART_COLORS[seg.part] }}>
                        {slide.parts.find((p) => p.id === seg.part)?.name}
                      </span>
                      {seg.text}
                    </motion.p>
                  ))}
                </motion.div>
              ) : (
                <motion.div key="weak" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3">
                  <p className="rounded-xl border-2 border-dashed border-[#B0574A]/50 px-4 py-6 text-center font-serif text-[26px]">“{slide.weak}”</p>
                  <ul className="mt-4 grid grid-cols-2 gap-2 text-[13.5px]">
                    {slide.parts.map((p) => (
                      <li key={p.id} className="flex items-center gap-2 text-foreground-muted">
                        <FiX className="h-4 w-4 text-[#B0574A]" /> No {p.name.toLowerCase()}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[13px] text-foreground-subtle">Result: a generic list you cannot use or check.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Reveal>

        <Reveal delay={0.55} from="right">
          <div className="flex h-[338px] flex-col items-center rounded-2xl border border-border bg-surface p-3 shadow-sm">
            <CardLabel className="self-start">Refinement loop</CardLabel>
            <div className="relative mt-1 h-[236px] w-[236px]">
              <svg viewBox="0 0 236 236" className="absolute inset-0" aria-hidden>
                <circle cx="118" cy="118" r={R} fill="none" stroke="#E4E9EF" strokeWidth="2" strokeDasharray="5 6" />
                <motion.circle
                  cx="118"
                  cy="118"
                  r={R}
                  fill="none"
                  stroke={C5.secondary}
                  strokeWidth="3"
                  strokeLinecap="round"
                  transform="rotate(-90 118 118)"
                  initial={false}
                  animate={{ pathLength: (loopAt + 1) / slide.loop.length }}
                  transition={{ duration: 0.5 }}
                />
              </svg>
              {slide.loop.map((s, i) => {
                const a = -Math.PI / 2 + (i / slide.loop.length) * Math.PI * 2;
                const x = 118 + R * Math.cos(a);
                const y = 118 + R * Math.sin(a);
                const on = i <= loopAt;
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={isPrint}
                    onClick={() => setLoopAt(i)}
                    className={cn(
                      'absolute flex w-[92px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg px-1.5 py-1 text-center text-[11.5px] font-semibold leading-tight shadow-sm transition-colors',
                      on ? 'text-white' : 'border border-border bg-surface text-foreground-muted',
                    )}
                    style={{ left: x, top: y, background: on ? (i === slide.loop.length - 1 ? C5.good : C5.primary) : undefined }}
                  >
                    {s}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={isPrint}
                onClick={() => setLoopAt((l) => (l + 1) % slide.loop.length)}
                className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent-soft text-accent"
                aria-label="Next step"
              >
                <FiRotateCw className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-auto text-center text-[12.5px] font-semibold leading-snug text-foreground-muted">{slide.note}</p>
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}
