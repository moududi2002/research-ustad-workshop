// src/components/fc-batch01/slides/layouts/class-05/WritingC5.tsx
'use client';

// Part 3 — writing tools with integrity, the research toolbox by stage and
// researcher profiles (ORCID, Google Scholar, ResearchGate).

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiAlertOctagon, FiCheck, FiExternalLink, FiX } from 'react-icons/fi';
import type { C5ProfilesSlide, C5ToolboxSlide, C5WritingSlide } from '@/data/fc-batch01/class-05/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { C5, C5Glyph, CardLabel, hostOf, ToolCard, ToolMono } from './C5Kit';
import { Checklist } from './LiteratureC5';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Writing tools                                                       */
/* ------------------------------------------------------------------ */

export function C5Writing({ slide }: { slide: C5WritingSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-4 gap-3">
        {slide.tools.map((t, i) => (
          <Reveal key={t.name} delay={0.08 + i * 0.08} from="up">
            <ToolCard tool={t} compact className="h-[112px]" />
          </Reveal>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-[1fr_1fr_330px] gap-4">
        <Reveal delay={0.4} from="up">
          <div className="h-[250px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <CardLabel tone="good">Ethical use</CardLabel>
            <ul className="mt-2.5 space-y-2">
              {slide.dos.map((t) => (
                <li key={t} className="flex items-start gap-2 text-[14.5px] leading-snug">
                  <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2F7D62]" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.5} from="up">
          <div className="h-[250px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <CardLabel tone="bad">Never</CardLabel>
            <ul className="mt-2.5 space-y-2">
              {slide.donts.map((t) => (
                <li key={t} className="flex items-start gap-2 text-[14.5px] leading-snug">
                  <FiX className="mt-0.5 h-4 w-4 shrink-0 text-[#B0574A]" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.6} from="right">
          <div className="flex h-[250px] flex-col rounded-2xl p-4 text-white shadow-sm" style={{ background: C5.support }}>
            <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-white/65">AI detectors are not proof</p>
            <p className="mt-2 font-serif text-[56px] font-semibold leading-none text-[#E9C7BE]">{slide.detector.value}</p>
            <p className="mt-2 text-[13.5px] leading-snug text-white/90">{slide.detector.label}</p>
            <a href={slide.detector.source.url} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1 text-[11.5px] text-white/65 hover:text-white">
              {slide.detector.source.label} <FiExternalLink className="h-3 w-3" />
            </a>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.75}>
        <div className="mt-3 flex items-center justify-between gap-4">
          <p className="font-serif text-[20px] italic text-accent">“{slide.quote}”</p>
          <Sources sources={slide.sources} className="shrink-0" />
        </div>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Toolbox by research stage                                           */
/* ------------------------------------------------------------------ */

export function C5Toolbox({ slide }: { slide: C5ToolboxSlide }) {
  const isPrint = useIsPrint();
  const [on, setOn] = useState<number | null>(null);
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-4 gap-3">
        {slide.stages.map((s, i) => {
          const dim = on !== null && on !== i;
          return (
            <Reveal key={s.name} delay={0.06 + i * 0.05} from="scale">
              <motion.button
                type="button"
                disabled={isPrint}
                onClick={() => setOn(on === i ? null : i)}
                animate={{ opacity: dim ? 0.35 : 1, scale: on === i ? 1.03 : 1 }}
                className={cn('flex h-[142px] w-full flex-col rounded-2xl border bg-surface p-3.5 text-left shadow-sm', on === i ? 'border-accent! border-2' : 'border-border')}
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: i % 2 ? C5.secondary : C5.primary }}>
                    <C5Glyph name={s.icon} className="h-4.5 w-4.5" />
                  </span>
                  <span className="text-[15px] font-bold leading-tight">{s.name}</span>
                </span>
                <span className="mt-2.5 flex flex-wrap gap-1.5">
                  {s.tools.map((t) => (
                    <span key={t} className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[12px] font-semibold text-foreground-muted">
                      {t}
                    </span>
                  ))}
                </span>
              </motion.button>
            </Reveal>
          );
        })}
        <Reveal delay={0.7} from="scale">
          <div className="flex h-[142px] items-center rounded-2xl p-4 text-[15px] font-semibold leading-snug text-white" style={{ background: C5.support }}>
            {slide.note}
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Researcher profiles                                                 */
/* ------------------------------------------------------------------ */

export function C5Profiles({ slide }: { slide: C5ProfilesSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_380px] gap-5">
        <div className="space-y-3">
          {slide.tools.map((t, i) => (
            <Reveal key={t.name} delay={0.1 + i * 0.12} from="left">
              <a
                href={t.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-[130px] items-center gap-5 rounded-2xl border border-border bg-surface p-5 shadow-sm transition-colors hover:border-accent!"
              >
                <ToolMono tool={t} size={64} />
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-[25px] font-semibold leading-tight">{t.name}</p>
                  <p className="mt-0.5 text-[14.5px] leading-snug text-foreground-muted">{t.what}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-accent">
                    {hostOf(t.url)} <FiExternalLink className="h-3 w-3" />
                  </p>
                </div>
                <span className="w-[200px] shrink-0 rounded-xl bg-accent-soft/70 px-3 py-2 text-[13px] font-semibold leading-snug text-accent">{t.why}</span>
              </a>
            </Reveal>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <Reveal delay={0.3} from="right">
            <Checklist items={slide.checklist} title="Profile checklist" />
          </Reveal>
          <Reveal delay={0.45} from="right">
            <p className="flex items-start gap-2.5 rounded-2xl border-l-4 bg-[#B0574A]/8 px-4 py-3 text-[14px] font-semibold leading-snug" style={{ borderLeftColor: C5.bad }}>
              <FiAlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-[#B0574A]" />
              {slide.warning}
            </p>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}
