// src/components/fc-batch01/deck/DeckNotes.tsx
'use client';

import { motion } from 'framer-motion';
import { FiX } from 'react-icons/fi';
import type { FcSlide } from '@/data/fc-batch01/types';

/** Presenter notes drawer — toggled with the N key. */
export default function DeckNotes({
  slide,
  index,
  total,
  onClose,
}: {
  slide: FcSlide;
  index: number;
  total: number;
  onClose: () => void;
}) {
  return (
    <motion.aside
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 24, opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="absolute bottom-[68px] left-1/2 z-30 w-[min(720px,calc(100%-1.5rem))] -translate-x-1/2 rounded-2xl border border-border bg-surface/95 p-4 shadow-xl backdrop-blur-md"
      aria-label="Presenter notes"
    >
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
          Presenter notes · {index + 1}/{total} · {slide.label}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notes"
          className="rounded-full p-1 text-foreground-subtle hover:bg-surface-muted hover:text-foreground"
        >
          <FiX className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-foreground-muted">
        {slide.notes ?? 'No notes for this slide.'}
      </p>
    </motion.aside>
  );
}
