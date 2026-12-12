// src/components/fc-batch01/deck/DeckOverview.tsx
'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FiX } from 'react-icons/fi';
import type { FcDeckMeta, FcSlide } from '@/data/fc-batch01/types';
import FcSlideRenderer from '../slides/FcSlideRenderer';
import { DeckModeProvider } from '../slides/primitives/DeckMode';
import { STAGE_H, STAGE_W } from '../slides/primitives/SlideFrame';
import { cn } from '@/lib/utils';

const THUMB_W = 232;
const THUMB_SCALE = THUMB_W / STAGE_W;

/** Grid of live thumbnails (rendered in static "print" mode). */
export default function DeckOverview({
  meta,
  slides,
  current,
  onSelect,
  onClose,
}: {
  meta: FcDeckMeta;
  slides: FcSlide[];
  current: number;
  onSelect: (i: number) => void;
  onClose: () => void;
}) {
  const currentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center' });
    currentRef.current?.focus();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="absolute inset-0 z-40 flex flex-col bg-background/95 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Slide overview"
    >
      <div className="flex items-center justify-between border-b border-border px-6 py-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
            {meta.session} · Overview
          </p>
          <p className="font-serif text-lg">{meta.title}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close overview"
          className="rounded-full border border-border p-2 text-foreground-muted hover:text-foreground"
        >
          <FiX className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto grid max-w-7xl grid-cols-[repeat(auto-fill,minmax(232px,1fr))] gap-5">
          {slides.map((s, i) => (
            /* div, not <button>: thumbnails contain slide buttons, and
               nested buttons are invalid HTML */
            <div
              key={s.id}
              ref={i === current ? currentRef : undefined}
              role="button"
              tabIndex={0}
              aria-label={`Go to slide ${i + 1}: ${s.label}`}
              onClick={() => onSelect(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelect(i);
                }
              }}
              className="group cursor-pointer text-left focus-visible:outline-none"
            >
              <div
                className={cn(
                  'relative overflow-hidden rounded-lg border-2 transition-all group-hover:-translate-y-0.5 group-hover:shadow-lg group-focus-visible:ring-2 group-focus-visible:ring-accent',
                  i === current ? 'border-accent! shadow-md' : 'border-border',
                )}
                style={{ width: THUMB_W, height: STAGE_H * THUMB_SCALE }}
              >
                <div
                  className="pointer-events-none absolute left-0 top-0 origin-top-left"
                  style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${THUMB_SCALE})` }}
                  aria-hidden
                  inert
                >
                  <DeckModeProvider value={{ mode: 'print', meta, index: i, total: slides.length }}>
                    <FcSlideRenderer slide={s} />
                  </DeckModeProvider>
                </div>
              </div>
              <p className="mt-1.5 flex items-center gap-2 text-[12px] text-foreground-muted">
                <span className="font-mono text-foreground-subtle">{String(i + 1).padStart(2, '0')}</span>
                <span className="truncate">{s.label}</span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
