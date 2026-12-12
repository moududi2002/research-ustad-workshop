// src/components/fc-batch01/slides/layouts/class-04/ExperimentC4.tsx
'use client';

// Part 3: experimental design, train/validation/test + over-fitting,
// and evaluation metrics with an interactive confusion matrix.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertTriangle, FiCheck, FiChevronRight, FiMinus, FiPlus } from 'react-icons/fi';
import type { C4ExperimentSlide, C4MetricsSlide, C4SplitSlide } from '@/data/fc-batch01/class-04/slide-types';
import { metricsOf, type Matrix } from '@/data/fc-batch01/class-04/live-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { C4 } from './C4Icons';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Shared: confusion matrix                                            */
/* ------------------------------------------------------------------ */

export function ConfusionMatrix({
  m,
  positive,
  negative,
  onChange,
  cell = 112,
}: {
  m: Matrix;
  positive: string;
  negative: string;
  onChange?: (m: Matrix) => void;
  cell?: number;
}) {
  const cells: { key: keyof Matrix; name: string; good: boolean }[] = [
    { key: 'tp', name: 'True positive', good: true },
    { key: 'fn', name: 'False negative', good: false },
    { key: 'fp', name: 'False positive', good: false },
    { key: 'tn', name: 'True negative', good: true },
  ];
  const bump = (k: keyof Matrix, d: number) => onChange?.({ ...m, [k]: Math.max(0, m[k] + d) });
  return (
    <div className="inline-grid items-center gap-1.5" style={{ gridTemplateColumns: `auto ${cell}px ${cell}px` }}>
      <span />
      <span className="text-center text-[11px] font-bold uppercase tracking-wider text-foreground-subtle">Predicted {positive}</span>
      <span className="text-center text-[11px] font-bold uppercase tracking-wider text-foreground-subtle">Predicted {negative}</span>
      {cells.map((c, i) => (
        <MatrixCell
          key={c.key}
          label={i % 2 === 0 ? `Actual ${i < 2 ? positive : negative}` : null}
          name={c.name}
          abbr={c.key.toUpperCase()}
          value={m[c.key]}
          good={c.good}
          size={cell}
          onBump={onChange ? (d) => bump(c.key, d) : undefined}
        />
      ))}
    </div>
  );
}

function MatrixCell({
  label,
  name,
  abbr,
  value,
  good,
  size,
  onBump,
}: {
  label: string | null;
  name: string;
  abbr: string;
  value: number;
  good: boolean;
  size: number;
  onBump?: (d: number) => void;
}) {
  return (
    <>
      {label !== null && <span className="pr-1 text-right text-[11px] font-bold uppercase leading-tight tracking-wider text-foreground-subtle">{label}</span>}
      <div
        className="relative flex flex-col items-center justify-center rounded-xl border-2"
        style={{ height: size, borderColor: good ? `${C4.good}66` : `${C4.bad}66`, background: good ? `${C4.good}12` : `${C4.bad}12` }}
      >
        <span className="text-[11px] font-bold" style={{ color: good ? C4.good : C4.bad }}>
          {abbr}
        </span>
        <motion.span key={value} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="font-serif text-[34px] font-semibold leading-none">
          {value}
        </motion.span>
        <span className="mt-0.5 text-[10.5px] text-foreground-subtle">{name}</span>
        {onBump && (
          <span className="absolute bottom-1 right-1 flex gap-0.5">
            <button type="button" aria-label={`decrease ${abbr}`} onClick={() => onBump(-1)} className="rounded bg-surface p-0.5 text-foreground-subtle hover:text-foreground">
              <FiMinus className="h-3 w-3" />
            </button>
            <button type="button" aria-label={`increase ${abbr}`} onClick={() => onBump(1)} className="rounded bg-surface p-0.5 text-foreground-subtle hover:text-foreground">
              <FiPlus className="h-3 w-3" />
            </button>
          </span>
        )}
      </div>
    </>
  );
}

export function MetricBars({ m, compact }: { m: Matrix; compact?: boolean }) {
  const v = metricsOf(m);
  const rows: [string, number][] = [
    ['Accuracy', v.accuracy],
    ['Precision', v.precision],
    ['Recall', v.recall],
    ['F1-score', v.f1],
  ];
  return (
    <div className={cn('space-y-2', compact && 'space-y-1.5')}>
      {rows.map(([name, val], i) => (
        <div key={name} className="flex items-center gap-2.5">
          <span className={cn('w-[78px] shrink-0 font-semibold', compact ? 'text-[12.5px]' : 'text-[14px]')}>{name}</span>
          <div className={cn('relative flex-1 overflow-hidden rounded-full bg-surface-muted', compact ? 'h-4' : 'h-5')}>
            <motion.span
              className="absolute inset-y-0 left-0 rounded-full"
              style={{ background: [C4.primary, C4.soft, C4.secondary, C4.support][i] }}
              initial={false}
              animate={{ width: `${val * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <span className={cn('w-[48px] text-right font-mono font-bold', compact ? 'text-[13px]' : 'text-[15px]')}>{val.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Experimental design                                                 */
/* ------------------------------------------------------------------ */

export function C4Experiment({ slide }: { slide: C4ExperimentSlide }) {
  const isPrint = useIsPrint();
  const [done, setDone] = useState(isPrint ? slide.example.plan.length : 0);
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <p className="max-w-[1000px] text-[17px] text-foreground-muted">{slide.definition}</p>
      </Reveal>
      <div className="mt-4 grid grid-cols-[440px_1fr] gap-5">
        <Reveal delay={0.1}>
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Basic components</p>
            <ol className="mt-3 grid grid-cols-2 gap-2">
              {slide.components.map((c, i) => (
                <motion.li
                  key={c}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.06 }}
                  className={cn('flex h-[62px] items-center gap-2.5 rounded-xl px-3', i === 4 || i === 5 ? 'bg-[#C99589]/20' : 'bg-surface-muted/80')}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white" style={{ background: C4.primary }}>
                    {i + 1}
                  </span>
                  <span className="text-[14px] font-semibold leading-tight">{c}</span>
                </motion.li>
              ))}
            </ol>
            <p className="mt-2 text-[12px] text-foreground-subtle">Highlighted: compare your method with a baseline.</p>
          </div>
        </Reveal>
        <Reveal delay={0.2} from="right">
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#B0574A]/[0.07] px-3.5 py-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B0574A]">Problem</p>
                <p className="text-[14px] leading-snug">{slide.example.problem}</p>
              </div>
              <div className="rounded-xl bg-accent-soft/70 px-3.5 py-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-accent">Research question</p>
                <p className="text-[14px] font-semibold leading-snug">{slide.example.question}</p>
              </div>
            </div>
            <p className="mt-3 text-[12px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">Experimental plan · click to run</p>
            <ol className="mt-2 space-y-1.5">
              {slide.example.plan.map((p, i) => (
                <li key={p}>
                  <button
                    type="button"
                    onClick={() => setDone(i + 1 === done ? i : i + 1)}
                    className={cn('flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors', i < done ? '!border-[#2F7D62]/40 bg-[#2F7D62]/[0.08]' : 'border-border')}
                  >
                    <span className={cn('flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold', i < done ? 'bg-[#2F7D62] text-white' : 'bg-surface-muted text-foreground-subtle')}>
                      {i < done ? <FiCheck className="h-3.5 w-3.5" /> : i + 1}
                    </span>
                    <span className="text-[14.5px]">{p}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.5}>
        <p className="mt-3 text-[15px] font-semibold text-highlight">Important: {slide.important}</p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Train / validation / test + fitting                                 */
/* ------------------------------------------------------------------ */

const PRESETS = [
  [70, 15, 15],
  [80, 10, 10],
  [60, 20, 20],
];

export function C4Split({ slide }: { slide: C4SplitSlide }) {
  const [shares, setShares] = useState(slide.parts.map((p) => p.share));
  const [complexity, setComplexity] = useState(5);
  const tones = [C4.primary, C4.secondary, C4.support];

  // simple illustrative error curves (0–1)
  const xs = Array.from({ length: 41 }, (_, i) => 1 + (i * 9) / 40);
  const train = (x: number) => 0.62 * Math.exp(-0.34 * (x - 1)) + 0.04;
  const val = (x: number) => 0.6 * Math.exp(-0.42 * (x - 1)) + 0.005 * (x - 1) ** 2 + 0.12;
  const W = 380;
  const H = 190;
  const px = (x: number) => 30 + ((x - 1) / 9) * (W - 40);
  const py = (y: number) => 10 + (1 - y / 0.7) * (H - 40);
  const path = (f: (x: number) => number) => xs.map((x, i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)},${py(f(x)).toFixed(1)}`).join(' ');
  const zone = complexity <= 3 ? 0 : complexity >= 7.5 ? 2 : 1;

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_420px] gap-5">
        <div className="flex flex-col gap-3.5">
          <Reveal>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl px-4 py-2.5 text-white" style={{ background: C4.primary }}>
                <p className="text-[15px] font-semibold">{slide.features}</p>
              </div>
              <div className="rounded-xl px-4 py-2.5 text-white" style={{ background: C4.secondary }}>
                <p className="text-[15px] font-semibold">{slide.labels}</p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Split {slide.total.toLocaleString()} records</p>
                <div className="flex gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p.join()}
                      type="button"
                      onClick={() => setShares(p)}
                      className={cn('rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-semibold', shares.join() === p.join() ? 'border-[#333456]! bg-[#333456] text-white' : 'border-border text-foreground-muted')}
                    >
                      {p.join(' : ')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-3 flex h-[58px] overflow-hidden rounded-xl">
                {slide.parts.map((p, i) => (
                  <motion.div
                    key={p.name}
                    className="flex flex-col items-center justify-center text-white"
                    style={{ background: tones[i] }}
                    initial={false}
                    animate={{ width: `${shares[i]}%` }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                  >
                    <span className="text-[14px] font-bold">{p.name}</span>
                    <span className="font-mono text-[13px]">{Math.round((shares[i] / 100) * slide.total)}</span>
                  </motion.div>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {slide.parts.map((p, i) => (
                  <p key={p.name} className="text-[12.5px] leading-snug text-foreground-muted">
                    <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: tones[i] }} />
                    {p.use}
                  </p>
                ))}
              </div>
              <p className="mt-1.5 text-[11.5px] italic text-foreground-subtle">{slide.note}</p>
            </div>
          </Reveal>
          <Reveal delay={0.3}>
            <div className="flex items-center">
              {slide.workflow.map((w, i) => (
                <div key={w} className="flex flex-1 items-center">
                  <span className="flex h-[42px] flex-1 items-center justify-center rounded-lg bg-surface-muted text-center text-[13px] font-semibold leading-tight">{w}</span>
                  {i < slide.workflow.length - 1 && <FiChevronRight className="mx-0.5 h-4 w-4 shrink-0 text-foreground-subtle" />}
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.4}>
            <div className="flex h-[78px] items-center gap-4 rounded-2xl px-4 text-white" style={{ background: C4.support }}>
              <FiAlertTriangle className="h-6 w-6 shrink-0 text-[#E7C3BA]" />
              <span className="font-serif text-[38px] font-semibold leading-none">{slide.leakage.value}</span>
              <span className="text-[13px] leading-snug text-white/85">{slide.leakage.label}</span>
            </div>
            <Sources sources={[slide.leakage.source]} className="mt-1" />
          </Reveal>
        </div>

        <Reveal delay={0.2} from="right">
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Under-fitting vs over-fitting</p>
            <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full">
              <line x1={30} y1={H - 30} x2={W - 8} y2={H - 30} stroke="currentColor" className="text-border" />
              <line x1={30} y1={10} x2={30} y2={H - 30} stroke="currentColor" className="text-border" />
              <text x={W - 10} y={H - 14} textAnchor="end" fontSize={11} className="fill-foreground-subtle">model complexity →</text>
              <text x={14} y={H / 2} fontSize={11} transform={`rotate(-90 14 ${H / 2})`} textAnchor="middle" className="fill-foreground-subtle">error</text>
              <path d={path(train)} fill="none" stroke={C4.primary} strokeWidth={3} />
              <path d={path(val)} fill="none" stroke={C4.secondary} strokeWidth={3} />
              <motion.line
                initial={false}
                animate={{ x1: px(complexity), x2: px(complexity) }}
                y1={10}
                y2={H - 30}
                stroke={C4.support}
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
              <motion.circle initial={false} animate={{ cx: px(complexity), cy: py(train(complexity)) }} r={6} fill={C4.primary} />
              <motion.circle initial={false} animate={{ cx: px(complexity), cy: py(val(complexity)) }} r={6} fill={C4.secondary} />
            </svg>
            <div className="flex gap-4 text-[12px] font-semibold">
              <span className="flex items-center gap-1.5">
                <span className="h-1 w-5 rounded" style={{ background: C4.primary }} /> Training error
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1 w-5 rounded" style={{ background: C4.secondary }} /> Validation error
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={complexity}
              onChange={(e) => setComplexity(Number(e.target.value))}
              aria-label="Model complexity"
              className="mt-3 w-full accent-[#333456]"
            />
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {slide.fit.map((f, i) => (
                <div key={f.name} className={cn('rounded-lg px-2 py-1.5 transition-colors', zone === i ? (i === 1 ? 'bg-[#2F7D62] text-white' : 'bg-[#B0574A] text-white') : 'bg-surface-muted')}>
                  <p className="text-[12.5px] font-bold">{f.name}</p>
                  <p className={cn('text-[11px] leading-snug', zone === i ? 'text-white/85' : 'text-foreground-muted')}>{f.text}</p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] italic text-foreground-subtle">Curves are illustrative.</p>
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Evaluation metrics                                                  */
/* ------------------------------------------------------------------ */

export function C4Metrics({ slide }: { slide: C4MetricsSlide }) {
  const [preset, setPreset] = useState(0);
  const [m, setM] = useState<Matrix>(() => {
    const p = slide.presets[0];
    return { tp: p.tp, fp: p.fp, fn: p.fn, tn: p.tn };
  });
  const pick = (i: number) => {
    const p = slide.presets[i];
    setPreset(i);
    setM({ tp: p.tp, fp: p.fp, fn: p.fn, tn: p.tn });
  };
  const v = metricsOf(m);
  const values = [v.accuracy, v.precision, v.recall, v.f1];

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <p className="text-[17px] text-foreground-muted">{slide.intro}</p>
      </Reveal>
      <div className="mt-4 grid grid-cols-[420px_1fr] gap-6">
        <Reveal delay={0.1}>
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="flex flex-wrap gap-1.5">
              {slide.presets.map((p, i) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => pick(i)}
                  className={cn('rounded-full border px-3 py-1 text-[12px] font-semibold', preset === i ? 'border-[#333456]! bg-[#333456] text-white' : 'border-border text-foreground-muted')}
                >
                  {p.name}
                </button>
              ))}
            </div>
            <div className="mt-3 flex justify-center">
              <ConfusionMatrix m={m} positive="+" negative="−" onChange={(x) => setM(x)} cell={118} />
            </div>
            <AnimatePresence mode="wait">
              <motion.p key={preset} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3 text-[12.5px] leading-snug text-foreground-muted">
                {slide.presets[preset].note} <span className="text-foreground-subtle">(± to change counts)</span>
              </motion.p>
            </AnimatePresence>
          </div>
        </Reveal>
        <div className="grid grid-cols-2 gap-3">
          {slide.metrics.map((x, i) => (
            <Reveal key={x.name} delay={0.15 + i * 0.08} from="scale">
              <div className="flex h-[170px] flex-col rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <div className="flex items-baseline justify-between">
                  <p className="text-[19px] font-bold">{x.name}</p>
                  <motion.p key={values[i]} initial={{ y: -6, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} className="font-serif text-[34px] font-semibold leading-none" style={{ color: [C4.primary, C4.soft, C4.secondary, C4.support][i] }}>
                    {values[i].toFixed(2)}
                  </motion.p>
                </div>
                <code className="mt-1.5 self-start rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[13px]">{x.formula}</code>
                <p className="mt-auto text-[13.5px] leading-snug text-foreground-muted">{x.question}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted">
                  <motion.div className="h-full rounded-full" style={{ background: [C4.primary, C4.soft, C4.secondary, C4.support][i] }} initial={false} animate={{ width: `${values[i] * 100}%` }} />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-6">
        <p className="text-[15px] font-semibold text-highlight">Important: {slide.important}</p>
        <Sources sources={slide.sources} className="shrink-0" />
      </div>
    </SlideFrame>
  );
}
