// src/components/fc-batch01/slides/layouts/class-04/DataC4.tsx
'use client';

// Part 2: data science with Python, anatomy of a dataset, preprocessing.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowRight, FiChevronRight } from 'react-icons/fi';
import type { C4DatasetSlide, C4PreprocessSlide, C4PythonSlide } from '@/data/fc-batch01/class-04/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Sources from '../../primitives/Sources';
import { C4 } from './C4Icons';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Data science & analytics with Python                                */
/* ------------------------------------------------------------------ */

export function C4Python({ slide }: { slide: C4PythonSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_1fr_300px] gap-3">
        {[
          { k: 'Data science', v: slide.dataScience, c: C4.primary },
          { k: 'Data analytics', v: slide.dataAnalytics, c: C4.soft },
        ].map((d, i) => (
          <Reveal key={d.k} delay={0.05 + i * 0.1}>
            <div className="h-[128px] rounded-2xl p-4 text-white shadow-sm" style={{ background: d.c }}>
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-white/70">{d.k}</p>
              <p className="mt-1.5 text-[18px] font-semibold leading-snug">{d.v}</p>
            </div>
          </Reveal>
        ))}
        <Reveal delay={0.25} from="right">
          <div className="flex h-[128px] items-center gap-3 rounded-2xl border border-border bg-surface px-4 shadow-sm">
            <span className="font-serif text-[46px] font-semibold leading-none text-[#C99589]">{slide.stat.value}</span>
            <span className="text-[12.5px] leading-snug text-foreground-muted">{slide.stat.label}</span>
          </div>
        </Reveal>
      </div>

      <Reveal delay={0.3}>
        <p className="mt-4 text-[13px] font-bold uppercase tracking-[0.16em] text-accent">Why Python? {slide.why}</p>
      </Reveal>
      <div className="mt-2 grid grid-cols-5 gap-3">
        {slide.libraries.map((l, i) => (
          <Reveal key={l.name} delay={0.35 + i * 0.08} from="scale">
            <div className="h-[146px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="text-[20px] font-bold" style={{ color: i % 2 ? C4.secondary : C4.primary }}>
                {l.name}
              </p>
              <p className="text-[14px] text-foreground-muted">{l.role}</p>
              <code className="mt-3 block truncate rounded-lg bg-[#1f2333] px-2.5 py-1.5 font-mono text-[12px] text-[#e6e9ef]">{l.code}</code>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.8}>
        <p className="mt-4 text-[13px] font-bold uppercase tracking-[0.16em] text-accent">A research workflow</p>
        <div className="mt-2 flex items-center">
          {slide.workflow.map((w, i) => (
            <div key={w} className="flex flex-1 items-center">
              <motion.span
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 + i * 0.12 }}
                className="flex h-[58px] flex-1 items-center justify-center rounded-xl text-[16px] font-bold text-white"
                style={{ background: [C4.support, C4.primary, C4.soft, C4.secondary, C4.support][i % 5] }}
              >
                {w}
              </motion.span>
              {i < slide.workflow.length - 1 && <FiChevronRight className="mx-1 h-5 w-5 shrink-0 text-foreground-subtle" />}
            </div>
          ))}
        </div>
      </Reveal>
      <Sources sources={slide.sources} className="mt-3 justify-end" />
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Anatomy of a dataset                                                */
/* ------------------------------------------------------------------ */

export function C4Dataset({ slide }: { slide: C4DatasetSlide }) {
  const [term, setTerm] = useState<C4DatasetSlide['terms'][number]['id']>('feature');
  const labelIdx = slide.table.columns.indexOf(slide.table.label);
  const cellOn = (r: number, c: number) =>
    term === 'dataset' ||
    (term === 'observation' && r === 1) ||
    (term === 'feature' && c !== labelIdx) ||
    (term === 'label' && c === labelIdx);
  const headOn = (c: number) => term === 'dataset' || (term === 'feature' && c !== labelIdx) || (term === 'label' && c === labelIdx);
  const tone = term === 'label' ? C4.secondary : term === 'observation' ? C4.soft : C4.primary;

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <p className="max-w-[900px] text-[18px] text-foreground-muted">{slide.definition}</p>
      </Reveal>
      <div className="mt-5 grid grid-cols-[320px_1fr] gap-6">
        <div className="flex flex-col gap-2.5">
          {slide.terms.map((t, i) => (
            <Reveal key={t.id} delay={0.1 + i * 0.08} from="left">
              <button
                type="button"
                onClick={() => setTerm(t.id)}
                className={cn(
                  'flex h-[74px] w-full flex-col justify-center rounded-2xl border px-4 text-left shadow-sm transition-colors',
                  term === t.id ? 'border-transparent text-white' : 'border-border bg-surface',
                )}
                style={term === t.id ? { background: t.id === 'label' ? C4.secondary : t.id === 'observation' ? C4.soft : C4.primary } : undefined}
              >
                <span className="text-[17px] font-bold">{t.name}</span>
                <span className={cn('text-[13.5px]', term === t.id ? 'text-white/85' : 'text-foreground-muted')}>{t.text}</span>
              </button>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.2} from="right">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <p className="mb-3 text-[12px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">Student performance dataset</p>
            <table className="w-full border-separate border-spacing-1.5 text-center">
              <thead>
                <tr>
                  {slide.table.columns.map((c, ci) => (
                    <th key={c} className="rounded-lg px-3 py-2.5 text-[15px] font-bold transition-colors" style={headOn(ci) ? { background: tone, color: '#fff' } : { background: 'rgb(var(--surface-muted))' }}>
                      {c}
                      <span className="block text-[10.5px] font-semibold uppercase tracking-wider opacity-75">{ci === labelIdx ? 'label · y' : 'feature · x'}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slide.table.rows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((v, ci) => (
                      <motion.td
                        key={ci}
                        className="rounded-lg px-3 py-3 font-mono text-[18px]"
                        initial={false}
                        animate={{ backgroundColor: cellOn(ri, ci) ? `${tone}29` : 'rgba(0,0,0,0)', scale: cellOn(ri, ci) ? 1.02 : 1 }}
                        transition={{ duration: 0.3 }}
                      >
                        {v}
                      </motion.td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex items-center justify-center gap-3 text-[14px] font-semibold">
              <span className="rounded-lg px-3 py-1.5 text-white" style={{ background: C4.primary }}>
                X = Study hours, Attendance, Previous GPA
              </span>
              <FiArrowRight className="h-5 w-5 text-foreground-subtle" />
              <span className="rounded-lg px-3 py-1.5 text-white" style={{ background: C4.secondary }}>
                y = Result
              </span>
            </div>
            <p className="mt-3 text-right text-[11.5px] italic text-foreground-subtle">{slide.footnote}</p>
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Preprocessing                                                       */
/* ------------------------------------------------------------------ */

export function C4Preprocess({ slide }: { slide: C4PreprocessSlide }) {
  const [active, setActive] = useState(0);
  const step = slide.steps[active];
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_420px] gap-5">
        <div className="grid grid-cols-3 grid-rows-2 gap-3">
          {slide.steps.map((s, i) => (
            <Reveal key={s.id} delay={0.05 + i * 0.07} from="scale">
              <button
                type="button"
                onClick={() => setActive(i)}
                className={cn(
                  'flex h-[128px] w-full flex-col justify-between rounded-2xl border p-4 text-left shadow-sm transition-all',
                  active === i ? '!border-[#3A5A78] bg-[#3A5A78] text-white' : 'border-border bg-surface',
                )}
              >
                <span className={cn('font-mono text-[13px] font-bold', active === i ? 'text-white/70' : 'text-foreground-subtle')}>{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className="block text-[18px] font-bold leading-tight">{s.name}</span>
                  <span className={cn('mt-0.5 block text-[13px]', active === i ? 'text-white/80' : 'text-foreground-muted')}>{s.what}</span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.3} from="right">
          <div className="flex h-[268px] flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">{step.name}</p>
            <AnimatePresence mode="wait">
              <motion.div key={active} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 flex flex-1 flex-col justify-center gap-3">
                <motion.div initial={{ x: -12, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="rounded-xl border-2 border-dashed border-[#B0574A]/50 bg-[#B0574A]/[0.06] px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#B0574A]">Before</p>
                  <p className="font-mono text-[18px]">{step.before}</p>
                </motion.div>
                <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.25 }} className="mx-auto">
                  <FiArrowRight className="h-6 w-6 rotate-90 text-foreground-subtle" />
                </motion.div>
                <motion.div initial={{ x: 12, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="rounded-xl border-2 border-[#2F7D62]/50 bg-[#2F7D62]/[0.07] px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#2F7D62]">After</p>
                  <p className="font-mono text-[18px]">{step.after}</p>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
      <div className="mt-4 grid grid-cols-[1fr_420px] gap-5">
        <Reveal delay={0.5}>
          <div className="flex h-[92px] items-center rounded-2xl px-5 text-white" style={{ background: C4.support }}>
            <p className="text-[15px] leading-snug">
              <b className="text-[#E7C3BA]">Real example · </b>
              {slide.realExample.text}
            </p>
          </div>
          <Sources sources={[slide.realExample.source]} className="mt-1.5" />
        </Reveal>
        <Reveal delay={0.6} from="right">
          <div className="flex h-[92px] items-center justify-center rounded-2xl border-2 border-[#C99589] bg-[#C99589]/10 px-5 text-center">
            <p className="font-serif text-[22px] leading-snug">{slide.keyIdea}</p>
          </div>
        </Reveal>
      </div>
      <p className="mt-1 text-[11px] italic text-foreground-subtle">Before / after values are illustrative.</p>
    </SlideFrame>
  );
}
