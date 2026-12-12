// src/components/fc-batch01/slides/layouts/class-03/DesignC3.tsx
'use client';

// Thread 1 · approaches, the study-design map and the interactive design finder.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowLeft, FiArrowRight, FiCheck, FiRotateCcw, FiX } from 'react-icons/fi';
import type { C3ApproachesSlide, C3DesignFinderSlide, C3DesignsSlide } from '@/data/fc-batch01/class-03/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Icon from '../../primitives/Icon';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { cn } from '@/lib/utils';

const BRAND = { primary: '#3A5A78', secondary: '#C99589', support: '#333456' };
const APPROACH_COLORS = [BRAND.primary, BRAND.secondary, BRAND.support];

/* ------------------------------------------------------------------ */
/* Approaches — three-column comparison                                */
/* ------------------------------------------------------------------ */

export function C3Approaches({ slide }: { slide: C3ApproachesSlide }) {
  const [focus, setFocus] = useState<number | null>(null);
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-3 gap-4">
        {slide.approaches.map((a, i) => {
          const c = APPROACH_COLORS[i];
          const dim = focus !== null && focus !== i;
          return (
            <Reveal key={a.name} delay={0.08 + i * 0.12} from="scale">
              <button
                type="button"
                onClick={() => setFocus(focus === i ? null : i)}
                className={cn('flex h-[408px] w-full flex-col overflow-hidden rounded-2xl border bg-surface text-left shadow-sm transition-all', dim ? 'opacity-40' : 'opacity-100', focus === i && 'scale-[1.02] shadow-lg')}
                style={{ borderColor: focus === i ? c : undefined }}
              >
                <div className="flex items-center gap-3 px-5 py-4 text-white" style={{ background: c }}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
                    <Icon name={a.icon} className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-white/75">Approach {i + 1}</span>
                    <span className="block font-sans text-[21px] font-bold leading-tight">{a.name}</span>
                  </span>
                </div>
                <div className="flex flex-1 flex-col px-5 py-4">
                  <p className="text-[14.5px] leading-snug text-foreground-muted">{a.focus}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {[
                      ['Main data', a.data],
                      ['Common methods', a.methods],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-lg bg-surface-muted px-2.5 py-1.5">
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">{k}</p>
                        <p className="text-[13px] font-semibold leading-snug">{v}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: c }}>
                    Examples
                  </p>
                  <ul className="mt-1 space-y-1.5">
                    {a.examples.map((e) => (
                      <li key={e} className="flex items-start gap-2 text-[13.5px] leading-snug">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: c }} />
                        {e}
                      </li>
                    ))}
                  </ul>
                </div>
              </button>
            </Reveal>
          );
        })}
      </div>
      <Reveal delay={0.5}>
        <div className="mt-3 flex items-center justify-between gap-6">
          <p className="text-[15.5px] font-semibold text-highlight">{slide.keyMessage}</p>
          <Sources sources={slide.sources} className="shrink-0" />
        </div>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Four research designs — click a card to focus it                    */
/* ------------------------------------------------------------------ */

const DESIGN_COLORS = [BRAND.secondary, BRAND.primary, BRAND.support, '#5E7F99'];

export function C3Designs({ slide }: { slide: C3DesignsSlide }) {
  const [focus, setFocus] = useState<number | null>(null);
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-4 gap-4">
        {slide.designs.map((d, i) => {
          const c = DESIGN_COLORS[i % DESIGN_COLORS.length];
          const dim = focus !== null && focus !== i;
          return (
            <Reveal key={d.name} delay={0.08 + i * 0.1} from="scale">
              <button
                type="button"
                onClick={() => setFocus(focus === i ? null : i)}
                className={cn('flex h-[350px] w-full flex-col overflow-hidden rounded-2xl border bg-surface text-left shadow-sm transition-all', dim ? 'opacity-40' : 'opacity-100', focus === i && 'scale-[1.03] shadow-lg')}
                style={{ borderColor: focus === i ? c : undefined }}
              >
                <div className="px-5 pb-4 pt-5 text-white" style={{ background: c }}>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20">
                    <Icon name={d.icon} className="h-5 w-5" />
                  </span>
                  <p className="mt-3 font-sans text-[22px] font-bold leading-tight">{d.name}</p>
                </div>
                <div className="flex flex-1 flex-col gap-3 px-5 py-4">
                  <p className="text-[15px] font-semibold leading-snug">{d.aim}</p>
                  <div className="rounded-lg px-3 py-2" style={{ background: `${c}14` }}>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.14em]" style={{ color: c }}>
                      Example
                    </p>
                    <p className="text-[13.5px] italic leading-snug">{d.example}</p>
                  </div>
                  <p className="mt-auto text-[12.5px] text-foreground-muted">
                    <b className="text-foreground">Methods:</b> {d.methods}
                  </p>
                </div>
              </button>
            </Reveal>
          );
        })}
      </div>
      <Reveal delay={0.5}>
        <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-muted/60 px-4 py-2.5 text-[13.5px] text-foreground-muted">{slide.observational}</div>
      </Reveal>
      <Reveal delay={0.6}>
        <div className="mt-3 flex items-center justify-between gap-6">
          <p className="text-[14.5px] font-semibold text-highlight">{slide.important}</p>
          <Sources sources={slide.sources} className="shrink-0" />
        </div>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Design finder — click yes / no                                      */
/* ------------------------------------------------------------------ */

export function C3DesignFinder({ slide }: { slide: C3DesignFinderSlide }) {
  const isPrint = useIsPrint();
  const byId = Object.fromEntries(slide.nodes.map((n) => [n.id, n]));
  const [trail, setTrail] = useState<{ id: string; ans?: 'yes' | 'no' }[]>([{ id: slide.nodes[0].id }]);
  const [example, setExample] = useState(0);
  const cur = byId[trail[trail.length - 1].id];
  const results = slide.nodes.filter((n) => n.result);

  const answer = (a: 'yes' | 'no') => {
    const next = a === 'yes' ? cur.yes : cur.no;
    if (!next) return;
    setTrail((t) => [...t.slice(0, -1), { id: cur.id, ans: a }, { id: next }]);
  };

  if (isPrint) {
    return (
      <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
        <p className="text-[15px] text-foreground-muted">{slide.intro}</p>
        <ol className="mt-4 space-y-2">
          {slide.nodes
            .filter((n) => n.question)
            .map((n, i) => (
              <li key={n.id} className="rounded-xl border border-border bg-surface px-4 py-2 text-[14px]">
                <b>Q{i + 1}.</b> {n.question} <span className="text-accent">Yes → {labelOf(byId, n.yes)}</span> ·{' '}
                <span className="text-highlight">No → {labelOf(byId, n.no)}</span>
              </li>
            ))}
        </ol>
      </SlideFrame>
    );
  }

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <div className="flex items-center gap-3">
          <p className="text-[15px] text-foreground-muted">{slide.intro}</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">Try:</span>
          {slide.tryThese.map((t, i) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setExample(i);
                setTrail([{ id: slide.nodes[0].id }]);
              }}
              className={cn('rounded-full border px-3 py-1 text-[12.5px]', example === i ? 'border-accent! bg-accent-soft font-semibold text-accent' : 'border-border text-foreground-muted')}
            >
              {t}
            </button>
          ))}
        </div>
      </Reveal>

      <div className="mt-3 grid grid-cols-[1fr_300px] gap-4">
        <div className="h-[372px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <p className="rounded-xl bg-[#333456] px-4 py-2 text-[14px] italic text-white">“{slide.tryThese[example]}”</p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {trail.slice(0, -1).map((t, i) => (
              <span key={t.id} className="flex items-center gap-1.5">
                <span className={cn('rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold', t.ans === 'yes' ? 'bg-accent-soft text-accent' : 'bg-highlight/10 text-highlight')}>
                  Q{i + 1} · {t.ans === 'yes' ? 'Yes' : 'No'}
                </span>
                <FiArrowRight className="h-3 w-3 text-foreground-subtle" />
              </span>
            ))}
          </div>
          <AnimatePresence mode="wait">
            {cur.question ? (
              <motion.div key={cur.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="mt-4">
                <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Question {trail.length}</p>
                <p className="mt-1 font-serif text-[27px] leading-snug">{cur.question}</p>
                <div className="mt-5 flex gap-3">
                  <button type="button" onClick={() => answer('yes')} className="inline-flex items-center gap-2 rounded-2xl bg-accent px-8 py-3 text-[17px] font-bold text-white shadow-md hover:bg-accent-hover">
                    <FiCheck className="h-5 w-5" /> Yes
                  </button>
                  <button type="button" onClick={() => answer('no')} className="inline-flex items-center gap-2 rounded-2xl bg-highlight px-8 py-3 text-[17px] font-bold text-white shadow-md">
                    <FiX className="h-5 w-5" /> No
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div key={cur.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 20 }} className="mt-4 rounded-2xl border-2 border-accent! bg-accent-soft/60 p-5">
                <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Suggested design</p>
                <p className="mt-1 font-serif text-[32px] font-semibold leading-tight">{cur.result!.design}</p>
                <p className="mt-1 text-[15px] text-foreground-muted">{cur.result!.detail}</p>
                <p className="mt-2 text-[13.5px]">
                  <b>Typical question:</b> {cur.result!.example}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="mt-4 flex gap-2">
            {trail.length > 1 && (
              <button type="button" onClick={() => setTrail((t) => [...t.slice(0, -2), { id: t[t.length - 2].id }])} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-[12.5px] font-semibold text-foreground-muted">
                <FiArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            )}
            <button type="button" onClick={() => setTrail([{ id: slide.nodes[0].id }])} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-[12.5px] font-semibold text-foreground-muted">
              <FiRotateCcw className="h-3.5 w-3.5" /> Start over
            </button>
          </div>
        </div>

        <div className="h-[372px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">Possible destinations</p>
          <ul className="mt-2 space-y-1.5">
            {results.map((r) => {
              const on = cur.id === r.id;
              return (
                <motion.li
                  key={r.id}
                  animate={{ scale: on ? 1.04 : 1 }}
                  className={cn('rounded-xl border px-3 py-1.5', on ? 'border-accent! bg-accent text-white shadow-md' : 'border-border bg-background')}
                >
                  <p className="text-[13.5px] font-bold">{r.result!.design}</p>
                  {on && <p className="text-[11.5px] leading-snug text-white/80">{r.result!.detail}</p>}
                </motion.li>
              );
            })}
          </ul>
        </div>
      </div>
    </SlideFrame>
  );
}

function labelOf(byId: Record<string, { result?: { design: string } }>, id?: string) {
  if (!id) return '';
  const n = byId[id];
  return n?.result ? n.result.design : 'next question';
}
