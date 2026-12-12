// src/components/fc-batch01/slides/layouts/class-05/LiteratureC5.tsx
'use client';

// Part 2 — literature tools: a generic tool deep-dive (Perplexity,
// Elicit & Consensus), the citation-map slide (illustrative graph) and the
// NotebookLM paper-reading slide.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertTriangle, FiBookmark, FiCheck, FiExternalLink, FiFileText, FiPlay, FiStar } from 'react-icons/fi';
import type { C5GraphSlide, C5NotebookSlide, C5ToolSlide } from '@/data/fc-batch01/class-05/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { SmallButton } from '../activities/Activity1Slide';
import { C5, CardLabel, CopyButton, ToolCard } from './C5Kit';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Verification checklist — click to tick                              */
/* ------------------------------------------------------------------ */

export function Checklist({ items, title = 'Before you cite', className }: { items: string[]; title?: string; className?: string }) {
  const isPrint = useIsPrint();
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const count = done.filter(Boolean).length;
  return (
    <div className={cn('rounded-2xl border border-border bg-surface p-4 shadow-sm', className)}>
      <div className="flex items-center justify-between">
        <CardLabel tone="good">{title}</CardLabel>
        <span className="font-mono text-[12px] text-foreground-subtle">
          {count}/{items.length}
        </span>
      </div>
      <ul className="mt-2 space-y-1.5">
        {items.map((it, i) => (
          <li key={it}>
            <button
              type="button"
              disabled={isPrint}
              onClick={() => setDone((p) => p.map((v, k) => (k === i ? !v : v)))}
              className="flex w-full items-center gap-2.5 text-left text-[14px] leading-snug"
            >
              <span
                className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors', done[i] ? 'border-[#2F7D62]! bg-[#2F7D62] text-white' : 'border-border')}
              >
                {done[i] && <FiCheck className="h-3.5 w-3.5" />}
              </span>
              <span className={cn(done[i] && 'text-foreground-subtle line-through')}>{it}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tool deep-dive                                                      */
/* ------------------------------------------------------------------ */

export function C5ToolView({ slide }: { slide: C5ToolSlide }) {
  const isPrint = useIsPrint();
  const two = slide.tools.length > 1;
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_1.05fr] gap-5">
        <div className="flex flex-col gap-3">
          <div className={cn('grid gap-3', two && 'grid-cols-2')}>
            {slide.tools.map((t, i) => (
              <Reveal key={t.name} delay={0.1 + i * 0.1} from="left">
                <ToolCard tool={t} className="h-[118px]" compact={two} />
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.3} from="left">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <CardLabel>How to use it</CardLabel>
              <ol className="mt-2.5 space-y-2.5">
                {slide.how.map((h, i) => (
                  <li key={h.title} className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-bold text-white" style={{ background: i % 2 ? C5.secondary : C5.primary }}>
                      {i + 1}
                    </span>
                    <span>
                      <span className="block text-[15px] font-semibold leading-tight">{h.title}</span>
                      <span className="block text-[13px] leading-snug text-foreground-muted">{h.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
          <Reveal delay={0.45} from="left">
            <div className="flex gap-3 rounded-2xl border-l-4 bg-[#B0574A]/8 px-4 py-3" style={{ borderLeftColor: C5.bad }}>
              <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B0574A]" />
              <div>
                <p className="text-[14.5px] font-bold">{slide.caution.title}</p>
                <p className="text-[13px] leading-snug text-foreground-muted">{slide.caution.text}</p>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="flex flex-col gap-3">
          <Reveal delay={0.25} from="right">
            <div className="rounded-2xl p-4 text-white shadow-sm" style={{ background: C5.support }}>
              <div className="flex items-center justify-between">
                <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-white/65">{slide.example.label}</p>
                {!isPrint && <CopyButton text={slide.example.text} />}
              </div>
              <p className="mt-2 font-mono text-[14px] leading-relaxed">
                <span className="mr-1 text-[#E9C7BE]">›</span>
                {slide.example.text}
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.4} from="right">
            <Checklist items={slide.checks} />
          </Reveal>
          <Sources sources={slide.sources} className="mt-auto" />
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Citation map — illustrative graph + workflow                        */
/* ------------------------------------------------------------------ */

/** Illustrative layout only — not real papers. year → colour, cites → size. */
const NODES = [
  { id: 's', x: 300, y: 190, year: 2015, cites: 9, seed: true },
  { id: 'a', x: 180, y: 120, year: 2012, cites: 7 },
  { id: 'b', x: 150, y: 235, year: 2013, cites: 5 },
  { id: 'c', x: 230, y: 315, year: 2016, cites: 4 },
  { id: 'd', x: 405, y: 105, year: 2019, cites: 8, saved: true },
  { id: 'e', x: 470, y: 205, year: 2020, cites: 6, saved: true },
  { id: 'f', x: 390, y: 300, year: 2019, cites: 7, saved: true },
  { id: 'g', x: 520, y: 315, year: 2023, cites: 3 },
  { id: 'h', x: 545, y: 120, year: 2022, cites: 4, saved: true },
  { id: 'i', x: 75, y: 160, year: 2010, cites: 6 },
  { id: 'j', x: 300, y: 60, year: 2017, cites: 3 },
  { id: 'k', x: 95, y: 320, year: 2011, cites: 3 },
] as const;
const EDGES: [string, string][] = [
  ['s', 'a'], ['s', 'b'], ['s', 'c'], ['s', 'd'], ['s', 'e'], ['s', 'f'], ['s', 'j'],
  ['a', 'i'], ['b', 'k'], ['a', 'b'], ['d', 'h'], ['e', 'g'], ['e', 'h'], ['f', 'g'], ['c', 'f'], ['d', 'e'], ['b', 'i'],
];
const yearColor = (y: number) => {
  const t = Math.min(1, Math.max(0, (y - 2010) / 13));
  // light (old) → primary (new)
  const mix = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `rgb(${mix(205, 58)},${mix(219, 90)},${mix(230, 120)})`;
};

export function C5Graph({ slide }: { slide: C5GraphSlide }) {
  const isPrint = useIsPrint();
  const [step, setStep] = useState(isPrint ? 5 : 0);
  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
  const node = (id: string) => byId[id];
  const visible = (id: string) => step >= 1 || id === 's';
  const faint = (id: string) => !visible(id);
  const highlight = (n: (typeof NODES)[number]) => {
    if (step === 2) return n.year < 2015 ? 'old' : n.year > 2015 ? 'new' : null;
    if (step === 3) return n.cites >= 7 ? 'star' : null;
    if (step >= 4 && 'saved' in n && n.saved) return 'saved';
    return null;
  };

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[620px_1fr] gap-5">
        <Reveal delay={0.1} from="left">
          <div className="relative h-[452px] rounded-2xl border border-border bg-surface p-2 shadow-sm">
            <svg viewBox="0 0 620 380" className="h-[380px] w-full">
              {EDGES.map(([a, b]) => {
                const A = node(a);
                const B = node(b);
                const on = visible(a) && visible(b) && step >= 1;
                return (
                  <motion.line
                    key={`${a}${b}`}
                    x1={A.x}
                    y1={A.y}
                    x2={B.x}
                    y2={B.y}
                    stroke="#C9D3DD"
                    strokeWidth={1.6}
                    initial={false}
                    animate={{ opacity: on ? 1 : 0.25 }}
                    transition={{ duration: 0.4 }}
                  />
                );
              })}
              {NODES.map((n, i) => {
                const r = 9 + n.cites * 2.4;
                const h = highlight(n);
                const show = visible(n.id);
                return (
                  <motion.g key={n.id} initial={false} animate={{ opacity: show ? 1 : faint(n.id) ? 0.22 : 0, scale: show ? 1 : 0.85 }} transition={{ delay: show ? i * 0.04 : 0, duration: 0.4 }} style={{ transformOrigin: `${n.x}px ${n.y}px` }}>
                    {h && (
                      <circle cx={n.x} cy={n.y} r={r + 6} fill="none" stroke={h === 'old' ? C5.soft : h === 'new' ? C5.secondary : h === 'star' ? C5.warn : C5.good} strokeWidth={3} strokeDasharray={h === 'saved' ? undefined : '4 3'} />
                    )}
                    <circle cx={n.x} cy={n.y} r={r} fill={'seed' in n && n.seed ? C5.secondary : yearColor(n.year)} stroke="#fff" strokeWidth={2} />
                    <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize="11" fontWeight={700} fill={n.year >= 2016 || ('seed' in n && n.seed) ? '#fff' : '#333456'}>
                      {'seed' in n && n.seed ? 'SEED' : `’${String(n.year).slice(2)}`}
                    </text>
                    {h === 'saved' && (
                      <g transform={`translate(${n.x + r - 4} ${n.y - r - 4})`}>
                        <circle r="9" fill={C5.good} />
                        <path d="M-4 0 L-1 3 L4 -3" stroke="#fff" strokeWidth="2" fill="none" />
                      </g>
                    )}
                  </motion.g>
                );
              })}
            </svg>
            <div className="flex items-center justify-between px-3 text-[11.5px] text-foreground-subtle">
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="h-3 w-3 rounded-full" style={{ background: yearColor(2010) }} /> older
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-3 w-3 rounded-full" style={{ background: yearColor(2023) }} /> newer
                </span>
                <span>size = citations · closer = more similar</span>
              </span>
              <span className="rounded-full bg-surface-muted px-2 py-0.5 font-semibold italic">Illustrative — not real data</span>
            </div>
            <div className="mt-1 px-3">
              <Sources sources={slide.sources} />
            </div>
          </div>
        </Reveal>

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            {slide.tools.map((t, i) => (
              <Reveal key={t.name} delay={0.2 + i * 0.1} from="right">
                <ToolCard tool={t} compact className="h-[148px]" />
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.4} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <CardLabel>Workflow</CardLabel>
                {!isPrint && (
                  <SmallButton onClick={() => setStep((s) => (s + 1) % slide.steps.length)} icon={<FiPlay />}>
                    Next step
                  </SmallButton>
                )}
              </div>
              <ol className="mt-2 space-y-1">
                {slide.steps.map((s, i) => (
                  <li key={s}>
                    <button
                      type="button"
                      disabled={isPrint}
                      onClick={() => setStep(i)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[14px] transition-colors',
                        i === step ? 'bg-accent font-semibold text-white' : i < step ? 'text-foreground' : 'text-foreground-subtle',
                      )}
                    >
                      <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold', i === step ? 'bg-white/20' : 'bg-surface-muted')}>
                        {i < step ? <FiCheck className="h-3 w-3" /> : i + 1}
                      </span>
                      {s}
                      {i === 3 && step === 3 && <FiStar className="ml-auto h-4 w-4" />}
                      {i === 4 && step === 4 && <FiBookmark className="ml-auto h-4 w-4" />}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
          <Reveal delay={0.55} from="right">
            <p className="rounded-2xl px-4 py-2.5 font-serif text-[17px] leading-snug text-white" style={{ background: C5.support }}>
              “{slide.quote}”
            </p>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* NotebookLM — ask six questions, build a structured summary          */
/* ------------------------------------------------------------------ */

export function C5Notebook({ slide }: { slide: C5NotebookSlide }) {
  const isPrint = useIsPrint();
  const [asked, setAsked] = useState<boolean[]>(() => slide.questions.map(() => isPrint));
  const [last, setLast] = useState<number | null>(null);
  const ask = (i: number) => {
    setAsked((p) => p.map((v, k) => (k === i ? true : v)));
    setLast(i);
  };

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[340px_1fr] gap-5">
        <div className="flex flex-col gap-3">
          <Reveal delay={0.1} from="left">
            <ToolCard tool={slide.tool} />
          </Reveal>
          <Reveal delay={0.15} from="left">
            <p className="rounded-xl bg-highlight/10 px-3 py-2 text-[12.5px] font-semibold leading-snug text-highlight">{slide.rename}</p>
          </Reveal>
          <Reveal delay={0.25} from="left">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <CardLabel>Ask the paper</CardLabel>
              <ul className="mt-2 space-y-1.5">
                {slide.questions.map((q, i) => (
                  <li key={q.q}>
                    <button
                      type="button"
                      disabled={isPrint}
                      onClick={() => ask(i)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[13px] leading-snug transition-colors',
                        last === i ? 'border-accent! bg-accent-soft/60' : asked[i] ? 'border-border text-foreground-subtle' : 'border-border hover:bg-surface-muted',
                      )}
                    >
                      <span className="font-mono text-[11px] font-bold text-accent">Q{i + 1}</span>
                      {q.q}
                    </button>
                  </li>
                ))}
              </ul>
              {!isPrint && (
                <div className="mt-2">
                  <SmallButton onClick={() => setAsked(slide.questions.map(() => true))} icon={<FiPlay />}>
                    Ask all
                  </SmallButton>
                </div>
              )}
            </div>
          </Reveal>
        </div>

        <div className="flex flex-col gap-3">
          <Reveal delay={0.2} from="right">
            <div className="flex items-center gap-2">
              {slide.flow.map((f, i) => (
                <div key={f} className="flex flex-1 items-center gap-2">
                  <span className={cn('flex h-[40px] flex-1 items-center justify-center rounded-xl px-2 text-center text-[13px] font-semibold leading-tight', i === slide.flow.length - 1 ? 'text-white' : 'bg-accent-soft text-accent')} style={i === slide.flow.length - 1 ? { background: C5.good } : undefined}>
                    {f}
                  </span>
                  {i < slide.flow.length - 1 && <span className="text-foreground-subtle">→</span>}
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.3} from="right">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <FiFileText className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                <div className="min-w-0 flex-1">
                  <CardLabel tone="muted">Structured summary · example paper</CardLabel>
                  <a href={slide.paper.url} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-[13.5px] font-semibold leading-snug hover:text-accent">
                    {slide.paper.citation} <FiExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
              </div>
              <dl className="mt-3 divide-y divide-border">
                {slide.questions.map((q, i) => {
                  const text = slide.paper.summary[q.field] ?? '';
                  const todo = text.startsWith('→');
                  return (
                    <div key={q.field} className="grid h-[42px] grid-cols-[110px_1fr] items-center gap-3">
                      <dt className="text-[12px] font-bold uppercase tracking-wider text-foreground-subtle">{q.field}</dt>
                      <dd className="text-[13.5px] leading-snug">
                        <AnimatePresence mode="wait">
                          {asked[i] ? (
                            <motion.span key="a" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className={cn('block', todo && 'font-semibold italic text-highlight')}>
                              {text}
                              {!todo && <sup className="ml-1 rounded bg-accent-soft px-1 font-mono text-[9.5px] text-accent">[{i + 1}]</sup>}
                            </motion.span>
                          ) : (
                            <motion.span key="q" className="block h-2.5 w-2/3 rounded-full bg-surface-muted" />
                          )}
                        </AnimatePresence>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </Reveal>
          <Reveal delay={0.4} from="right">
            <p className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13.5px] font-semibold text-white" style={{ background: C5.support }}>
              <FiCheck className="h-4 w-4 shrink-0" /> {slide.check}
            </p>
          </Reveal>
          <Sources sources={slide.sources} />
        </div>
      </div>
    </SlideFrame>
  );
}
