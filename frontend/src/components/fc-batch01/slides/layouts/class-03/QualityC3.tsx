// src/components/fc-batch01/slides/layouts/class-03/QualityC3.tsx
'use client';

// Thread 3 · ethics & quality (validity/reliability targets), reproducible
// methodology writing, and the step-by-step methodology blueprint.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowRight, FiCheck, FiX } from 'react-icons/fi';
import type { C3BlueprintSlide, C3QualitySlide, C3ReproSlide } from '@/data/fc-batch01/class-03/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Icon from '../../primitives/Icon';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Ethics & research quality                                           */
/* ------------------------------------------------------------------ */

const TARGETS: { label: string; pts: [number, number][]; good: [boolean, boolean] }[] = [
  { label: 'Reliable, not valid', pts: [[-14, -14], [-11, -16], [-16, -11], [-13, -12], [-15, -15]], good: [true, false] },
  { label: 'Valid, not reliable', pts: [[-12, 10], [13, -9], [9, 13], [-10, -12], [4, 2]], good: [false, true] },
  { label: 'Neither', pts: [[-16, 6], [14, -15], [-5, -18], [17, 9], [8, 17]], good: [false, false] },
  { label: 'Valid and reliable', pts: [[1, -1], [-2, 2], [2, 1], [-1, -2], [0, 2]], good: [true, true] },
];

export function C3Quality({ slide }: { slide: C3QualitySlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_1fr_330px] gap-4">
        <Reveal>
          <div className="h-[420px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Validity & reliability</p>
            <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-3">
              {TARGETS.map((t, ti) => (
                <div key={t.label} className="text-center">
                  <svg viewBox="-24 -24 48 48" className="mx-auto h-[118px] w-[118px]">
                    {[22, 15, 8].map((r, k) => (
                      <circle key={r} r={r} fill={k % 2 ? 'rgb(var(--surface))' : 'rgb(201 149 137 / 0.25)'} stroke="#C99589" strokeWidth="0.8" />
                    ))}
                    <circle r="2.5" fill="#C99589" />
                    {t.pts.map(([x, y], k) => (
                      <motion.circle key={k} cx={x} cy={y} r="2.3" fill="#333456" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 + ti * 0.25 + k * 0.06 }} />
                    ))}
                  </svg>
                  <p className="mt-1 text-[12px] font-semibold leading-tight">{t.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[12.5px] leading-snug text-foreground-muted">
              <b className="text-foreground">Valid</b> = measures the right thing · <b className="text-foreground">Reliable</b> = consistent
            </p>
          </div>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="flex h-[420px] flex-col rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Research bias</p>
            <ul className="mt-2 space-y-2">
              {slide.biases.map((b, i) => (
                <motion.li key={b.name} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }} className="rounded-xl bg-surface-muted/70 px-3 py-2">
                  <p className="text-[14.5px] font-bold">{b.name}</p>
                  <p className="text-[12.5px] leading-snug text-foreground-muted">{b.detail}</p>
                </motion.li>
              ))}
            </ul>
            <p className="mt-auto text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">Reduce it</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {slide.reduce.map((r) => (
                <span key={r} className="flex items-center gap-1 rounded-full bg-[#3A5A78]/10 px-2.5 py-1 text-[12px] font-semibold text-[#3A5A78]">
                  <FiCheck className="h-3 w-3" />
                  {r}
                </span>
              ))}
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.3} from="right">
          <div className="h-[420px] rounded-2xl p-4 text-white shadow-sm" style={{ background: '#333456' }}>
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-white/70">Ethics in data collection</p>
            <ol className="mt-3 space-y-2">
              {slide.ethics.map((e, i) => (
                <motion.li key={e} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45 + i * 0.07 }} className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#C99589] text-[12px] font-bold">{i + 1}</span>
                  <span className="text-[14.5px] font-semibold">{e}</span>
                </motion.li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.5}>
        <div className="mt-3 flex items-center justify-between gap-6">
          <p className="text-[14.5px] font-semibold text-highlight">Important: {slide.important}</p>
          <Sources sources={slide.sources} className="shrink-0" />
        </div>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Reproducibility — vague vs repeatable                               */
/* ------------------------------------------------------------------ */

function Highlighted({ text, marks, show }: { text: string; marks: { text: string; tag: string }[]; show: boolean }) {
  const re = new RegExp(`(${marks.map((m) => m.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  return (
    <>
      {text.split(re).map((part, i) => {
        const m = marks.find((x) => x.text === part);
        if (!m) return <span key={i}>{part}</span>;
        const k = marks.indexOf(m);
        return (
          <span key={i} className="relative">
            <motion.mark initial={false} animate={{ backgroundColor: show ? 'rgba(201,149,137,0.35)' : 'rgba(201,149,137,0)' }} transition={{ delay: show ? k * 0.12 : 0 }} className="rounded px-0.5 text-inherit">
              {part}
            </motion.mark>
            {show && (
              <motion.sup initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.12 }} className="ml-0.5 rounded bg-[#333456] px-1 py-px font-sans text-[9.5px] font-bold uppercase tracking-wide text-white not-italic">
                {m.tag}
              </motion.sup>
            )}
          </span>
        );
      })}
    </>
  );
}

export function C3Repro({ slide }: { slide: C3ReproSlide }) {
  const isPrint = useIsPrint();
  const [mode, setMode] = useState<'vague' | 'clear'>(isPrint ? 'clear' : 'vague');
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_300px] gap-5">
        <div>
          {!isPrint && (
            <div className="inline-flex rounded-full border border-border bg-surface p-1">
              <button type="button" onClick={() => setMode('vague')} className={cn('rounded-full px-4 py-1.5 text-[13px] font-semibold', mode === 'vague' ? 'bg-danger text-white' : 'text-foreground-muted')}>
                ✗ Hard to repeat
              </button>
              <button type="button" onClick={() => setMode('clear')} className={cn('rounded-full px-4 py-1.5 text-[13px] font-semibold', mode === 'clear' ? 'bg-accent text-white' : 'text-foreground-muted')}>
                ✓ Reproducible
              </button>
            </div>
          )}
          <div className="relative mt-3 h-[300px]">
            <AnimatePresence mode="wait">
              {mode === 'vague' ? (
                <motion.div key="v" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute inset-0 rounded-2xl border-2 border-dashed border-danger/40! bg-danger/[0.03] p-5">
                  <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-danger">Methodology · version 1</p>
                  <p className="mt-3 font-serif text-[24px] italic leading-snug">“{slide.vague}”</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {['Which students?', 'How many?', 'Which questionnaire?', 'Which statistics?', 'When?'].map((q, i) => (
                      <motion.span key={q} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 + i * 0.15 }} className="rounded-full bg-danger/10 px-3 py-1 text-[13px] font-semibold text-danger">
                        {q}
                      </motion.span>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div key="c" initial={isPrint ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute inset-0 rounded-2xl border-2 border-accent/50! bg-accent-soft/40 p-5">
                  <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Methodology · version 2</p>
                  <p className="mt-3 font-serif text-[17.5px] leading-[1.75]">
                    “<Highlighted text={slide.clear} marks={slide.marks} show />”
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <p className="mt-2 text-[11.5px] italic text-foreground-subtle">{slide.footnote}</p>
        </div>
        <div className="space-y-3">
          <Reveal delay={0.15} from="right">
            <div className="rounded-2xl bg-gradient-to-br from-[#333456] to-[#3A5A78] p-4 text-white shadow-md">
              <p className="font-serif text-[46px] font-semibold leading-none">{slide.stat.value}</p>
              <p className="mt-1.5 text-[13px] leading-snug text-white/85">{slide.stat.label}</p>
              <a href={slide.stat.source.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 block text-[11px] text-white/60 underline">
                {slide.stat.source.label}
              </a>
            </div>
          </Reveal>
          <Reveal delay={0.3} from="right">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Reproducibility checklist</p>
              <ul className="mt-2 space-y-1.5">
                {slide.checklist.map((c, i) => (
                  <li key={c} className="flex items-start gap-2 text-[13px]">
                    {mode === 'clear' ? <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> : <FiX className="mt-0.5 h-4 w-4 shrink-0 text-danger" />}
                    <motion.span key={`${mode}-${i}`} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }}>
                      {c}
                    </motion.span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Methodology blueprint                                               */
/* ------------------------------------------------------------------ */

export function C3Blueprint({ slide }: { slide: C3BlueprintSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-7 gap-2.5">
        {slide.steps.map((s, i) => (
          <Reveal key={s.name} delay={0.08 + i * 0.08} from="scale">
            <div className="relative h-[200px] rounded-2xl border border-border bg-surface p-3 shadow-sm">
              <span className="absolute -top-2.5 left-3 rounded-full bg-[#C99589] px-2 py-0.5 font-mono text-[11px] font-bold text-white">{i + 1}</span>
              <span className="mt-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#3A5A78] text-white">
                <Icon name={s.icon} className="h-5 w-5" />
              </span>
              <p className="mt-2 text-[14.5px] font-bold leading-tight">{s.name}</p>
              <ul className="mt-2 space-y-1">
                {s.points.map((p) => (
                  <li key={p} className="text-[12px] leading-snug text-foreground-muted">
                    • {p}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.7}>
        <div className="mt-5 rounded-2xl border border-[#3A5A78]/30! bg-[#3A5A78]/[0.05] px-4 py-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#3A5A78] dark:text-accent">Example methodology flow</p>
          <div className="mt-3 flex items-center">
            {slide.flow.map((f, i) => (
              <div key={f} className="flex flex-1 items-center">
                <motion.span
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.9 + i * 0.25 }}
                  className={cn('flex h-[54px] flex-1 items-center justify-center rounded-xl px-2 text-center text-[13px] font-bold leading-tight', i === slide.flow.length - 1 ? 'bg-[#C99589] text-white' : 'bg-[#3A5A78] text-white')}
                >
                  {f}
                </motion.span>
                {i < slide.flow.length - 1 && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.05 + i * 0.25 }} className="px-1 text-[#C99589]">
                    <FiArrowRight className="h-4 w-4" />
                  </motion.span>
                )}
              </div>
            ))}
          </div>
        </div>
      </Reveal>
      <Reveal delay={1.2}>
        <p className="mt-4 text-center font-serif text-[19px] font-semibold text-highlight">{slide.principle}</p>
      </Reveal>
    </SlideFrame>
  );
}
