// src/components/fc-batch01/slides/layouts/class-04/DemoC4.tsx
'use client';

// Live demonstration: a notebook-style stepper. Every output shown here was
// produced by running public/fc-batch01/class-04/session04-live-demo.ipynb
// on the real dataset, so the slide works as a fallback when the live
// Colab run is slow — and as a script for the presenter.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { FiChevronLeft, FiChevronRight, FiDownload, FiExternalLink, FiPlay } from 'react-icons/fi';
import type { C4DemoOutput, C4DemoSlide } from '@/data/fc-batch01/class-04/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import { useIsPrint } from '../../primitives/DeckMode';
import { ConfusionMatrix } from './ExperimentC4';
import { C4 } from './C4Icons';
import { cn } from '@/lib/utils';

export function C4Demo({ slide }: { slide: C4DemoSlide }) {
  const isPrint = useIsPrint();
  const last = slide.cells.length - 1;
  const [index, setIndex] = useState(isPrint ? last : 0);
  const [ran, setRan] = useState<boolean[]>(() => slide.cells.map(() => isPrint));
  const cell = slide.cells[index];
  const done = ran[index];
  const go = (i: number) => setIndex(Math.max(0, Math.min(last, i)));
  const run = () => setRan((r) => r.map((v, k) => (k === index ? true : v)));

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[268px_1fr] gap-4">
        {/* left rail */}
        <div className="flex flex-col gap-2">
          <Reveal from="left">
            <div className="rounded-2xl p-3.5 text-white" style={{ background: C4.support }}>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/65">Dataset</p>
              <p className="text-[16px] font-bold">{slide.dataset.name}</p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {slide.dataset.facts.map((f) => (
                  <span key={f} className="rounded-full bg-white/12 px-2 py-0.5 text-[11px]">
                    {f}
                  </span>
                ))}
              </div>
              <a href={slide.dataset.source.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 block text-[10.5px] text-white/60 underline decoration-white/30 underline-offset-2">
                {slide.dataset.source.label}
              </a>
            </div>
          </Reveal>
          <Reveal delay={0.1} from="left">
            <ol className="space-y-0.5 rounded-2xl border border-border bg-surface p-2 shadow-sm">
              {slide.cells.map((c, i) => (
                <li key={c.title}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    className={cn('flex w-full items-center gap-2 rounded-lg px-2 py-[3px] text-left text-[12.5px] transition-colors', i === index ? 'bg-[#333456] text-white' : 'hover:bg-surface-muted')}
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold',
                        ran[i] ? 'bg-[#2F7D62] text-white' : i === index ? 'bg-white/20' : 'bg-surface-muted text-foreground-subtle',
                      )}
                    >
                      {i + 1}
                    </span>
                    <span className="truncate font-semibold">{c.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal delay={0.2} from="left">
            <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface p-2.5 shadow-sm">
              <span className="rounded-md bg-white p-1">
                <QRCodeSVG value={slide.colabUrl} size={50} marginSize={0} />
              </span>
              <div className="flex flex-col gap-1">
                <a href={slide.colabUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12.5px] font-bold text-accent hover:underline">
                  <FiExternalLink className="h-3.5 w-3.5" /> Open in Colab
                </a>
                <a href={slide.notebookUrl} download className="inline-flex items-center gap-1 text-[11.5px] text-foreground-muted hover:text-accent">
                  <FiDownload className="h-3 w-3" /> notebook (.ipynb)
                </a>
                <a href={slide.csvUrl} download className="inline-flex items-center gap-1 text-[11.5px] text-foreground-muted hover:text-accent">
                  <FiDownload className="h-3 w-3" /> diabetes.csv
                </a>
              </div>
            </div>
          </Reveal>
        </div>

        {/* notebook */}
        <Reveal delay={0.15} from="right">
          <div className="flex h-[470px] flex-col rounded-2xl border border-border bg-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-border px-4 py-2">
              <p className="text-[14px] font-bold">
                <span className="mr-2 font-mono text-foreground-subtle">Step {index + 1}/{slide.cells.length}</span>
                {cell.title}
              </p>
              {!isPrint && (
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="rounded-full border border-border p-1.5 disabled:opacity-35" aria-label="Previous cell">
                    <FiChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={run}
                    className={cn('inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-bold text-white', done ? 'bg-[#2F7D62]' : 'bg-[#333456]')}
                  >
                    <FiPlay className="h-3.5 w-3.5" /> {done ? 'Ran' : 'Run cell'}
                  </button>
                  <button type="button" onClick={() => go(index + 1)} disabled={index === last} className="rounded-full border border-border p-1.5 disabled:opacity-35" aria-label="Next cell">
                    <FiChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3.5">
              <div className="flex gap-2.5">
                <span className="pt-2 font-mono text-[12px] text-[#5E7F99]">In [{done ? index + 1 : ' '}]:</span>
                <pre className="flex-1 overflow-hidden rounded-xl bg-[#1f2333] px-4 py-2.5 font-mono text-[13.5px] leading-relaxed text-[#e6e9ef]">
                  <Highlight code={cell.code} />
                </pre>
              </div>
              <div className="min-h-0 flex-1">
                <AnimatePresence mode="wait">
                  {done ? (
                    <motion.div key={`o${index}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex h-full gap-2.5">
                      <span className="pt-1 font-mono text-[12px] text-[#C99589]">Out:</span>
                      <div className="min-w-0 flex-1">
                        <Output out={cell.output} />
                      </div>
                    </motion.div>
                  ) : (
                    <motion.p key={`w${index}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pl-12 pt-4 text-[13px] italic text-foreground-subtle">
                      Click “Run cell” to see the real output.
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
              <AnimatePresence>
                {done && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl bg-accent-soft/70 px-3.5 py-2 text-[13.5px] leading-snug">
                    <b className="text-accent">Say: </b>
                    {cell.say}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Minimal Python highlighting (keywords, strings, comments, numbers)  */
/* ------------------------------------------------------------------ */

const TOKEN = /(#.*$)|("[^"]*"|'[^']*')|\b(import|from|as|def|return|for|in|if|else|True|False|None)\b|\b(\d+(?:\.\d+)?)\b/gm;

function Highlight({ code }: { code: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of code.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) parts.push(code.slice(last, at));
    const cls = m[1] ? 'text-[#7f8aa3] italic' : m[2] ? 'text-[#E7C3BA]' : m[3] ? 'text-[#8fb3d9] font-semibold' : 'text-[#f0c987]';
    parts.push(
      <span key={k++} className={cls}>
        {m[0]}
      </span>,
    );
    last = at + m[0].length;
  }
  parts.push(code.slice(last));
  return <>{parts}</>;
}

/* ------------------------------------------------------------------ */
/* Outputs                                                             */
/* ------------------------------------------------------------------ */

function Output({ out }: { out: C4DemoOutput }) {
  if (out.type === 'text') {
    return <pre className="max-h-[230px] overflow-hidden rounded-xl border border-border bg-background px-4 py-2.5 font-mono text-[13px] leading-snug">{out.text}</pre>;
  }
  if (out.type === 'table') {
    return (
      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full text-right font-mono text-[12px]">
          <thead className="bg-surface-muted">
            <tr>
              <th className="px-2 py-1.5" />
              {out.columns.map((c) => (
                <th key={c} className={cn('px-2 py-1.5 font-sans text-[11px] font-bold', c === 'Outcome' && 'text-[#C99589]')}>
                  {c === 'DiabetesPedigreeFunction' ? 'DiabetesPedigree…' : c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {out.rows.map((r, i) => (
              <motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.08 }} className="border-t border-border">
                <td className="px-2 py-1.5 text-foreground-subtle">{i}</td>
                {r.map((v, j) => (
                  <td key={j} className={cn('px-2 py-1.5', v === 0 && j > 0 && j < 6 && 'font-bold text-[#B0574A]')}>
                    {v}
                  </td>
                ))}
              </motion.tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-border px-3 py-1 text-[11px] text-foreground-subtle">5 rows × 9 columns · red = suspicious zeros (we come back to them)</p>
      </div>
    );
  }
  if (out.type === 'bars') {
    const max = Math.max(...out.bars.map((b) => b.value));
    return (
      <div className="rounded-xl border border-border bg-background px-4 py-3">
        <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-foreground-subtle">{out.title}</p>
        <div className="space-y-2">
          {out.bars.map((b, i) => (
            <div key={b.label} className="flex items-center gap-3">
              <span className="w-[120px] font-mono text-[12.5px]">{b.label}</span>
              <div className="relative h-6 flex-1 rounded bg-surface-muted">
                <motion.span
                  className="absolute inset-y-0 left-0 rounded"
                  style={{ background: b.tone === 'b' ? C4.bad : C4.secondary }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(b.value / max) * 100}%` }}
                  transition={{ delay: 0.1 + i * 0.1, duration: 0.5 }}
                />
              </div>
              <span className="w-[42px] text-right font-mono text-[14px] font-bold">{b.value}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11.5px] text-foreground-subtle">of 768 rows · isna() said 0 for every column</p>
      </div>
    );
  }
  if (out.type === 'hist') {
    const max = Math.max(...out.series.flatMap((s) => s.counts));
    const W = 640;
    const H = 150;
    const n = out.bins.length - 1;
    const bw = (W - 40) / n;
    return (
      <div className="rounded-xl border border-border bg-background px-4 py-2.5">
        <p className="text-[12px] font-bold uppercase tracking-wider text-foreground-subtle">{out.title}</p>
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full">
          {out.series.map((s, si) =>
            s.counts.map((c, i) => {
              const h = (c / max) * (H - 40);
              return (
                <motion.rect
                  key={`${si}-${i}`}
                  x={30 + i * bw + bw * 0.08 + si * bw * 0.42}
                  width={bw * 0.42}
                  y={H - 22 - h}
                  height={h}
                  fill={s.tone === 'b' ? C4.secondary : C4.primary}
                  fillOpacity={0.9}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ delay: 0.03 * i, duration: 0.35 }}
                  style={{ transformOrigin: `0px ${H - 22}px` }}
                />
              );
            }),
          )}
          <line x1={28} y1={H - 22} x2={W - 6} y2={H - 22} stroke="currentColor" className="text-border" />
          {out.bins.filter((_, i) => i % 2 === 0).map((b, k) => (
            <text key={b} x={30 + k * 2 * bw} y={H - 6} fontSize={11} textAnchor="middle" className="fill-foreground-subtle">
              {b}
            </text>
          ))}
        </svg>
        <div className="flex gap-4 text-[12px] font-semibold">
          {out.series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm" style={{ background: s.tone === 'b' ? C4.secondary : C4.primary }} /> {s.name}
            </span>
          ))}
          <span className="ml-auto text-foreground-subtle">Glucose (mg/dL)</span>
        </div>
      </div>
    );
  }
  // metrics
  return (
    <div className="grid grid-cols-[1fr_auto] gap-4">
      <div className="rounded-xl border border-border bg-background px-4 py-3">
        <div className="mb-2 flex gap-4 text-[12px] font-semibold">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-[#c5cbd3]" /> Baseline
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm" style={{ background: C4.primary }} /> Logistic regression
          </span>
        </div>
        <div className="space-y-2.5">
          {out.rows.map((r, i) => (
            <div key={r.name}>
              <div className="flex justify-between text-[12.5px] font-semibold">
                <span>{r.name}</span>
                <span className="font-mono">
                  {r.baseline.toFixed(3)} → <b>{r.model.toFixed(3)}</b>
                </span>
              </div>
              <div className="mt-0.5 space-y-0.5">
                <div className="h-2 rounded bg-surface-muted">
                  <motion.div className="h-full rounded bg-[#c5cbd3]" initial={{ width: 0 }} animate={{ width: `${r.baseline * 100}%` }} transition={{ delay: 0.1 * i }} />
                </div>
                <div className="h-2 rounded bg-surface-muted">
                  <motion.div className="h-full rounded" style={{ background: C4.primary }} initial={{ width: 0 }} animate={{ width: `${r.model * 100}%` }} transition={{ delay: 0.1 * i + 0.2 }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-center">
        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-foreground-subtle">Confusion matrix · 154 test patients</p>
        <ConfusionMatrix m={out.matrix} positive="1" negative="0" cell={80} />
      </div>
    </div>
  );
}
