// src/components/fc-batch01/slides/layouts/class-04/AiC4.tsx
'use client';

// Part 1: what AI is, how AI ⊃ ML ⊃ DL, and where the research is.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowRight, FiHelpCircle } from 'react-icons/fi';
import type { C4AiSlide, C4NestedSlide, C4OpportunitiesSlide } from '@/data/fc-batch01/class-04/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { C4, C4Glyph } from './C4Icons';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* What is AI?                                                         */
/* ------------------------------------------------------------------ */

export function C4Ai({ slide }: { slide: C4AiSlide }) {
  const [focus, setFocus] = useState<number | null>(null);
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[390px_1fr] gap-5">
        <div className="flex flex-col gap-3">
          <Reveal>
            <div className="rounded-2xl p-5 text-white shadow-sm" style={{ background: C4.support }}>
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-white/65">Definition</p>
              <p className="mt-2 font-serif text-[22px] leading-snug">{slide.definition}</p>
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">AI in everyday life</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {slide.everyday.map((e, i) => (
                  <motion.span
                    key={e}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + i * 0.07 }}
                    className="rounded-full bg-[#C99589]/20 px-3 py-1 text-[13px] font-semibold"
                  >
                    {e}
                  </motion.span>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.3}>
            <p className="rounded-2xl border-l-4 border-[#C99589] bg-accent-soft/60 px-4 py-3 text-[15px] font-semibold">Key idea: {slide.keyIdea}</p>
          </Reveal>
        </div>
        <div className="grid grid-cols-3 grid-rows-2 gap-3">
          {slide.applications.map((a, i) => {
            const on = focus === i;
            return (
              <Reveal key={a.name} delay={0.1 + i * 0.07} from="scale">
                <button
                  type="button"
                  onClick={() => setFocus(on ? null : i)}
                  className={cn(
                    'flex h-[178px] w-full flex-col justify-between rounded-2xl border p-4 text-left shadow-sm transition-all',
                    on ? 'scale-[1.03] !border-[#3A5A78] bg-[#3A5A78] text-white' : 'border-border bg-surface',
                    focus !== null && !on && 'opacity-45',
                  )}
                >
                  <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl', on ? 'bg-white/15' : 'bg-accent-soft text-accent')}>
                    <C4Glyph name={a.icon} className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block text-[17px] font-bold leading-tight">{a.name}</span>
                    <span className={cn('mt-1 block text-[13px]', on ? 'text-white/80' : 'text-foreground-muted')}>{a.example}</span>
                  </span>
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>
      <Reveal delay={0.6}>
        <Sources sources={slide.sources} className="mt-3 justify-end" />
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* AI ⊃ ML ⊃ DL                                                        */
/* ------------------------------------------------------------------ */

const RINGS = [
  { r: 190, fill: '#E7EDF3', stroke: C4.primary },
  { r: 128, fill: '#F1E4E0', stroke: C4.secondary },
  { r: 68, fill: C4.support, stroke: C4.support },
];

export function C4Nested({ slide }: { slide: C4NestedSlide }) {
  const isPrint = useIsPrint();
  const [active, setActive] = useState(1);
  const layer = slide.layers[active];
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[400px_1fr] gap-6">
        <Reveal from="scale">
          <svg viewBox="0 0 400 400" className="h-[400px] w-[400px]">
            {RINGS.map((ring, i) => {
              const on = active === i;
              return (
                <g key={i} onClick={() => setActive(i)} className="cursor-pointer">
                  <motion.circle
                    cx={200}
                    cy={i === 0 ? 200 : i === 1 ? 250 : 290}
                    r={ring.r}
                    fill={ring.fill}
                    stroke={ring.stroke}
                    strokeWidth={on ? 4 : 1.5}
                    initial={isPrint ? false : { scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.15 + i * 0.2, type: 'spring', stiffness: 120, damping: 16 }}
                    style={{ transformOrigin: `200px ${i === 0 ? 200 : i === 1 ? 250 : 290}px` }}
                  />
                  <text
                    x={200}
                    y={i === 0 ? 46 : i === 1 ? 152 : 296}
                    textAnchor="middle"
                    className="pointer-events-none font-sans font-bold"
                    fontSize={i === 2 ? 26 : 22}
                    fill={i === 2 ? '#fff' : ring.stroke}
                  >
                    {slide.layers[i].short}
                  </text>
                  <text
                    x={200}
                    y={i === 0 ? 68 : i === 1 ? 174 : 318}
                    textAnchor="middle"
                    className="pointer-events-none"
                    fontSize={12.5}
                    fill={i === 2 ? 'rgba(255,255,255,0.8)' : '#5b6472'}
                  >
                    {slide.layers[i].name}
                  </text>
                </g>
              );
            })}
          </svg>
        </Reveal>

        <div className="flex flex-col gap-4">
          <div className="flex gap-2">
            {slide.layers.map((l, i) => (
              <button
                key={l.short}
                type="button"
                onClick={() => setActive(i)}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-[13px] font-bold transition-colors',
                  active === i ? 'border-[#333456]! bg-[#333456] text-white' : 'border-border text-foreground-muted',
                )}
              >
                {l.name}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="h-[136px] rounded-2xl border border-border bg-surface p-5 shadow-sm"
            >
              <p className="text-[19px] font-semibold leading-snug">{layer.definition}</p>
              <p className="mt-2.5 text-[14px] text-foreground-muted">
                <b className="text-foreground">Example:</b> {layer.example}
              </p>
            </motion.div>
          </AnimatePresence>

          <Reveal delay={0.4}>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Programming vs machine learning</p>
              {[
                { name: 'Traditional programming', parts: slide.programming.traditional, box: 'Program', tone: C4.soft },
                { name: 'Machine learning', parts: slide.programming.ml, box: 'Learning', tone: C4.secondary },
              ].map((row, ri) => (
                <div key={row.name} className="mt-3 flex items-center gap-2">
                  <span className="w-[150px] text-[13px] font-semibold">{row.name}</span>
                  <div className="flex flex-col gap-1">
                    {row.parts.slice(0, 2).map((p) => (
                      <span key={p} className="rounded-md bg-surface-muted px-2.5 py-0.5 text-center text-[12.5px] font-semibold">
                        {p}
                      </span>
                    ))}
                  </div>
                  <FlowArrow delay={0.6 + ri * 0.4} />
                  <span className="rounded-lg px-3 py-2 text-[13px] font-bold text-white" style={{ background: row.tone }}>
                    {row.box}
                  </span>
                  <FlowArrow delay={0.8 + ri * 0.4} />
                  <span className="rounded-lg border-2 px-3 py-1.5 text-[14px] font-bold" style={{ borderColor: row.tone }}>
                    {row.parts[2]}
                  </span>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.6}>
            <p className="text-[14.5px] font-semibold text-highlight">{slide.remember}</p>
          </Reveal>
        </div>
      </div>
      <Sources sources={slide.sources} className="mt-1 justify-end" />
    </SlideFrame>
  );
}

function FlowArrow({ delay }: { delay: number }) {
  return (
    <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay }}>
      <FiArrowRight className="h-5 w-5 text-foreground-subtle" />
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/* Research opportunities                                              */
/* ------------------------------------------------------------------ */

export function C4Opportunities({ slide }: { slide: C4OpportunitiesSlide }) {
  const [focus, setFocus] = useState<number | null>(null);
  const tones = [C4.primary, C4.support, C4.secondary];
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-3 gap-4">
        {slide.areas.map((a, i) => {
          const on = focus === i;
          return (
            <Reveal key={a.name} delay={0.08 + i * 0.12} from="up">
              <button
                type="button"
                onClick={() => setFocus(on ? null : i)}
                className={cn(
                  'flex h-[290px] w-full flex-col overflow-hidden rounded-2xl border bg-surface text-left shadow-sm transition-all',
                  on && 'scale-[1.02] shadow-lg',
                  focus !== null && !on && 'opacity-45',
                )}
                style={{ borderColor: on ? tones[i] : undefined }}
              >
                <span className="flex items-center gap-3 px-4 py-3 text-white" style={{ background: tones[i] }}>
                  <C4Glyph name={a.icon} className="h-5 w-5" />
                  <span className="text-[18px] font-bold">{a.name}</span>
                </span>
                <ul className="space-y-2 px-4 py-3.5">
                  {a.topics.map((t) => (
                    <li key={t} className="flex items-start gap-2 text-[16px] leading-snug">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: tones[i] }} />
                      {t}
                    </li>
                  ))}
                </ul>
              </button>
            </Reveal>
          );
        })}
      </div>
      <div className="mt-4 grid grid-cols-[1fr_330px] gap-4">
        <Reveal delay={0.5}>
          <div className="flex h-[108px] items-center gap-4 rounded-2xl border-2 border-dashed border-[#C99589] bg-[#C99589]/10 px-5">
            <FiHelpCircle className="h-8 w-8 shrink-0 text-[#C99589]" />
            <div>
              <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">Example research question</p>
              <p className="mt-1 font-serif text-[19px] leading-snug">{slide.question}</p>
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.6} from="right">
          <div className="flex h-[108px] items-center gap-3 rounded-2xl px-4 text-white" style={{ background: C4.support }}>
            <span className="font-serif text-[44px] font-semibold leading-none">{slide.stat.value}</span>
            <span className="text-[12.5px] leading-snug text-white/85">{slide.stat.label}</span>
          </div>
        </Reveal>
      </div>
      <Sources sources={slide.sources} className="mt-2 justify-end" />
    </SlideFrame>
  );
}
