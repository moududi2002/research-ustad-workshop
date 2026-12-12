// src/components/fc-batch01/slides/layouts/class-04/CasesC4.tsx
'use client';

// Two real research problems through the same five-step pipeline.

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiMessageCircle } from 'react-icons/fi';
import type { C4CasesSlide } from '@/data/fc-batch01/class-04/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { C4, C4Glyph } from './C4Icons';
import { cn } from '@/lib/utils';

export function C4Cases({ slide }: { slide: C4CasesSlide }) {
  const isPrint = useIsPrint();
  const [step, setStep] = useState(isPrint ? 4 : -1);
  const tones = [C4.primary, C4.secondary];
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-2 gap-5">
        {slide.cases.map((c, ci) => (
          <Reveal key={c.title} delay={0.1 + ci * 0.15} from={ci ? 'right' : 'left'}>
            <article className="flex h-[408px] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
              <header className="flex items-center gap-3 px-5 py-3 text-white" style={{ background: tones[ci] }}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                  <C4Glyph name={c.icon} className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">Case study {String(ci + 1).padStart(2, '0')}</p>
                  <p className="text-[19px] font-bold leading-tight">{c.title}</p>
                </div>
              </header>
              <p className="px-5 pt-3 text-[14.5px]">
                <b>Objective:</b> {c.objective}
              </p>
              <ol className="relative mx-5 mt-2 space-y-1.5">
                <span className="absolute bottom-3 left-[89px] top-3 w-0.5 bg-border" aria-hidden />
                {c.pipeline.map((p, i) => {
                  const on = step < 0 || i <= step;
                  return (
                    <li key={p.step}>
                      <button type="button" onClick={() => setStep(i === step ? -1 : i)} className="relative flex w-full items-center gap-3 text-left">
                        <span className="w-[78px] text-right text-[11px] font-bold uppercase tracking-wider text-foreground-subtle">{p.step}</span>
                        <motion.span
                          className="relative z-10 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-white"
                          animate={{ backgroundColor: on ? tones[ci] : '#d5dae1', scale: i === step ? 1.35 : 1 }}
                        />
                        <motion.span
                          animate={{ opacity: on ? 1 : 0.35 }}
                          className={cn('flex-1 rounded-lg px-3 py-1.5 text-[14px] font-semibold', i === step ? 'bg-accent-soft' : 'bg-surface-muted/70')}
                        >
                          {p.value}
                        </motion.span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className="mx-5 mb-4 mt-auto rounded-xl border border-dashed border-border px-3.5 py-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-foreground-subtle">Real dataset · {c.dataset.name}</p>
                <p className="text-[12.5px] leading-snug">{c.dataset.detail}</p>
                <Sources sources={[c.dataset.source]} className="mt-1" />
              </div>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.5}>
        <div className="mt-3 flex items-center gap-3 rounded-2xl px-5 py-3 text-white" style={{ background: C4.support }}>
          <FiMessageCircle className="h-5 w-5 shrink-0 text-[#E7C3BA]" />
          <p className="text-[16px] font-semibold">Discuss: {slide.discussion}</p>
        </div>
      </Reveal>
    </SlideFrame>
  );
}
