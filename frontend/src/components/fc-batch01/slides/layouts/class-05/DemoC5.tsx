// src/components/fc-batch01/slides/layouts/class-05/DemoC5.tsx
'use client';

// Live demonstration — one topic through the whole AI-assisted workflow.
// A seven-step stepper: each step names the tool, the goal, a copyable
// prompt, what to show on screen and the verification checkpoint. Step 6
// is the literature matrix, filled from four real, linked papers. In print
// the slide becomes a one-page overview of all seven steps.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowLeft, FiArrowRight, FiCheckCircle, FiExternalLink, FiMonitor, FiShield } from 'react-icons/fi';
import type { C5DemoSlide, C5DemoStep } from '@/data/fc-batch01/class-05/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import { useIsPrint } from '../../primitives/DeckMode';
import { C5, CardLabel, CopyButton, hostOf } from './C5Kit';
import { cn } from '@/lib/utils';

const MATRIX_STEP = 5;

export function C5Demo({ slide }: { slide: C5DemoSlide }) {
  const isPrint = useIsPrint();
  const [at, setAt] = useState(0);
  const step = slide.steps[at];
  const last = slide.steps.length - 1;

  if (isPrint) return <DemoOverview slide={slide} />;

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      {/* stepper */}
      <Reveal delay={0.05}>
        <div className="relative flex items-start justify-between px-6">
          <div className="absolute left-[60px] right-[60px] top-[19px] h-[3px] rounded-full bg-surface-muted" />
          <motion.div
            className="absolute left-[60px] top-[19px] h-[3px] rounded-full"
            style={{ background: C5.secondary }}
            initial={false}
            animate={{ width: `calc((100% - 120px) * ${at / last})` }}
            transition={{ duration: 0.45 }}
          />
          {slide.steps.map((s, i) => (
            <button key={s.tool} type="button" onClick={() => setAt(i)} className="relative z-10 flex w-[120px] flex-col items-center gap-1">
              <span
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full border-2 font-mono text-[14px] font-bold transition-colors',
                  i === at ? 'border-accent! bg-accent text-white shadow-md' : i < at ? 'border-[#C99589]! bg-[#C99589] text-white' : 'border-border bg-surface text-foreground-subtle',
                )}
              >
                {i + 1}
              </span>
              <span className={cn('text-center text-[11.5px] font-semibold leading-tight', i === at ? 'text-foreground' : 'text-foreground-subtle')}>{s.tool}</span>
            </button>
          ))}
        </div>
      </Reveal>

      <AnimatePresence mode="wait">
        <motion.div key={at} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }} className="mt-3">
          {at === MATRIX_STEP ? <MatrixStep slide={slide} step={step} /> : <ToolStep step={step} n={at + 1} topic={slide.topic} />}
        </motion.div>
      </AnimatePresence>

      <div className="absolute bottom-3 right-16 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setAt((a) => Math.max(0, a - 1))}
          disabled={at === 0}
          aria-label="Previous step"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-foreground-muted hover:text-accent disabled:opacity-35"
        >
          <FiArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setAt((a) => Math.min(last, a + 1))}
          disabled={at === last}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-[13px] font-semibold text-white hover:bg-accent-hover disabled:opacity-35"
        >
          Next step <FiArrowRight className="h-4 w-4" />
        </button>
      </div>
    </SlideFrame>
  );
}

function ToolStep({ step, n, topic }: { step: C5DemoStep; n: number; topic: string }) {
  return (
    <div className="grid grid-cols-[1fr_360px] gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-highlight">Step {n} · {step.goal}</p>
            <h3 className="mt-0.5 font-serif text-[30px] font-semibold leading-tight">{step.tool}</h3>
          </div>
          <a
            href={step.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-[13px] font-semibold text-accent hover:border-accent!"
          >
            Open {hostOf(step.url)} <FiExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <div className="rounded-2xl p-4 text-white shadow-sm" style={{ background: C5.support }}>
          <div className="flex items-center justify-between">
            <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-white/60">Type this</p>
            <CopyButton text={step.prompt} />
          </div>
          <p className="mt-2 max-h-[170px] overflow-auto font-mono text-[14px] leading-relaxed">
            <span className="mr-1 text-[#E9C7BE]">›</span>
            {step.prompt}
          </p>
        </div>
        <p className="text-[12px] text-foreground-subtle">
          Topic: <b className="text-foreground-muted">{topic}</b>
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <CardLabel className="flex items-center gap-1.5">
            <FiMonitor className="h-3.5 w-3.5" /> Show on screen
          </CardLabel>
          <ol className="mt-2 space-y-2">
            {step.show.map((s, i) => (
              <motion.li key={s} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.1 }} className="flex items-start gap-2.5 text-[14.5px] leading-snug">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-[11px] font-bold text-accent">{i + 1}</span>
                {s}
              </motion.li>
            ))}
          </ol>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="rounded-2xl border-2 border-[#2F7D62]/60 bg-[#2F7D62]/8 p-4"
        >
          <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.14em] text-[#2F7D62]">
            <FiShield className="h-3.5 w-3.5" /> Verify before moving on
          </p>
          <p className="mt-1.5 text-[15px] font-semibold leading-snug">{step.verify}</p>
        </motion.div>
      </div>
    </div>
  );
}

function MatrixStep({ slide, step }: { slide: C5DemoSlide; step: C5DemoStep }) {
  const [shown, setShown] = useState(0);
  const all = shown >= slide.matrix.rows.length;
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-highlight">Step 6 · {step.goal}</p>
          <h3 className="mt-0.5 font-serif text-[26px] font-semibold leading-tight">Literature matrix</h3>
        </div>
        <div className="flex items-center gap-2">
          <p className="max-w-[420px] text-right text-[12px] leading-snug text-foreground-subtle">
            <FiShield className="mr-1 inline h-3.5 w-3.5 text-[#2F7D62]" />
            {step.verify}
          </p>
          <button
            type="button"
            onClick={() => setShown((s) => (all ? 0 : s + 1))}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-[13px] font-semibold text-accent hover:border-accent!"
          >
            {all ? 'Clear' : 'Add next paper'}
          </button>
        </div>
      </div>
      <div className="mt-2 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <table className="w-full table-fixed text-left">
          <colgroup>
            <col className="w-[150px]" />
            <col />
            <col className="w-[220px]" />
            <col className="w-[170px]" />
            <col className="w-[170px]" />
            <col className="w-[118px]" />
          </colgroup>
          <thead>
            <tr style={{ background: C5.primary }} className="text-white">
              {slide.matrix.columns.map((c) => (
                <th key={c} className="px-3 py-2 text-[11.5px] font-bold uppercase tracking-wider">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slide.matrix.rows.map((r, i) => (
              <tr key={r.cite} className="h-[64px] border-t border-border align-top">
                <td className="px-3 py-2">
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 text-[13px] font-bold leading-snug text-accent hover:underline">
                    {r.cite} <FiExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
                  </a>
                </td>
                {r.cells.map((c, k) => {
                  const todo = k === r.cells.length - 1;
                  return (
                    <td key={k} className="px-3 py-2 text-[12.5px] leading-snug">
                      <AnimatePresence>
                        {i < shown ? (
                          <motion.span
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: k * 0.08 }}
                            className={cn('block', todo && 'rounded-md border border-dashed border-[#C99589] px-1.5 py-0.5 font-semibold italic text-highlight')}
                          >
                            {c}
                          </motion.span>
                        ) : (
                          <span className="mt-1.5 block h-2 w-3/4 rounded-full bg-surface-muted" />
                        )}
                      </AnimatePresence>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 max-w-[880px] text-[12px] leading-snug text-foreground-subtle">{slide.matrix.note}</p>
    </div>
  );
}

/** Print / handout: all seven steps on one page. */
function DemoOverview({ slide }: { slide: C5DemoSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <p className="-mt-1 mb-3 text-[14px] text-foreground-muted">
        Topic: <b className="text-foreground">{slide.topic}</b>
      </p>
      <div className="grid grid-cols-4 gap-3">
        {slide.steps.map((s, i) => (
          <div key={s.tool} className="flex h-[196px] flex-col rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-[12px] font-bold text-white">{i + 1}</span>
              <span className="text-[14.5px] font-bold leading-tight">{s.tool}</span>
            </div>
            <p className="mt-1.5 text-[12.5px] font-semibold leading-snug text-highlight">{s.goal}</p>
            <ul className="mt-1.5 space-y-0.5 text-[11.5px] leading-snug text-foreground-muted">
              {s.show.map((x) => (
                <li key={x}>· {x}</li>
              ))}
            </ul>
            <p className="mt-auto flex items-start gap-1.5 text-[11.5px] font-semibold leading-snug text-[#2F7D62]">
              <FiCheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {s.verify}
            </p>
          </div>
        ))}
        <div className="flex h-[196px] flex-col justify-center rounded-2xl p-4 text-white" style={{ background: C5.support }}>
          <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-white/65">Literature matrix</p>
          <ul className="mt-2 space-y-1 text-[12.5px]">
            {slide.matrix.rows.map((r) => (
              <li key={r.cite}>· {r.cite}</li>
            ))}
          </ul>
        </div>
      </div>
    </SlideFrame>
  );
}
