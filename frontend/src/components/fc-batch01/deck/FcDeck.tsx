// src/components/fc-batch01/deck/FcDeck.tsx
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { FcDeckMeta, FcSlide } from '@/data/fc-batch01/types';
import FcSlideRenderer from '../slides/FcSlideRenderer';
import { DeckModeProvider } from '../slides/primitives/DeckMode';
import { STAGE_H, STAGE_W } from '../slides/primitives/SlideFrame';
import { useStageScale } from './useStageScale';
import DeckControls from './DeckControls';
import DeckOverview from './DeckOverview';
import DeckNotes from './DeckNotes';
import SlideClock from './SlideClock';

interface Props {
  meta: FcDeckMeta;
  slides: FcSlide[];
  /** Show the PDF button (admins only while presenting). */
  allowPrint?: boolean;
  /** Show slides without entrance animations. */
  calm?: boolean;
  /** Admin: every live control on the slides. */
  isAdmin?: boolean;
  /** Planned minutes per slide: shows the time spent on the current slide. */
  minutes?: number[];
}

/**
 * Presentation viewer for Research Foundation Course — Batch 01.
 * Every slide is drawn on a fixed 1280×720 stage and scaled to fit,
 * so the deck looks identical on a projector, a laptop and in the PDF.
 */
export default function FcDeck({ meta, slides, allowPrint = true, calm = false, isAdmin = false, minutes }: Props) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { ref: areaRef, scale } = useStageScale<HTMLDivElement>();

  const total = slides.length;
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [overview, setOverview] = useState(false);
  const [notes, setNotes] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  /* ---------------- Deep link: #slide-n ---------------- */
  const initialHash = useRef<string | null>(null);
  useEffect(() => {
    // Read once — survives React strict-mode's double effect run.
    if (initialHash.current === null) initialHash.current = window.location.hash;
    // "#7" = 7th slide, "#cost" = the slide with that id
    const m = initialHash.current.match(/^#(\d+)$/);
    const n = m ? Number(m[1]) - 1 : slides.findIndex((s) => `#${s.id}` === initialHash.current);
    if (n < 0 || n >= total) return;
    const id = requestAnimationFrame(() => setIndex(n));
    return () => cancelAnimationFrame(id);
  }, [total, slides]);

  useEffect(() => {
    window.history.replaceState(null, '', `#${index + 1}`);
  }, [index]);

  /* ---------------- Navigation ---------------- */
  const go = useCallback(
    (target: number) => {
      setIndex((i) => {
        const t = Math.max(0, Math.min(total - 1, target));
        if (t !== i) setDirection(t > i ? 1 : -1);
        return t;
      });
    },
    [total],
  );
  const next = useCallback(() => setIndex((i) => {
    if (i >= total - 1) return i;
    setDirection(1);
    return i + 1;
  }), [total]);
  const prev = useCallback(() => setIndex((i) => {
    if (i <= 0) return i;
    setDirection(-1);
    return i - 1;
  }), []);
  const exit = useCallback(() => router.push(meta.exitHref), [router, meta.exitHref]);

  /* ---------------- Fullscreen ---------------- */
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) await rootRef.current?.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      /* not supported */
    }
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  /* ---------------- Keyboard ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
          e.preventDefault();
          next();
          break;
        case ' ':
          if (t?.tagName === 'BUTTON') return;
          e.preventDefault();
          next();
          break;
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault();
          prev();
          break;
        case 'Home':
          e.preventDefault();
          go(0);
          break;
        case 'End':
          e.preventDefault();
          go(total - 1);
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          void toggleFullscreen();
          break;
        case 'o':
        case 'O':
          e.preventDefault();
          setOverview((v) => !v);
          break;
        case 'n':
        case 'N':
          e.preventDefault();
          setNotes((v) => !v);
          break;
        case 'Escape':
          if (document.fullscreenElement) return;
          if (overview) setOverview(false);
          else if (notes) setNotes(false);
          else exit();
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, go, total, toggleFullscreen, overview, notes, exit]);

  /* ---------------- Touch swipe ---------------- */
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const p = e.touches[0];
    touch.current = { x: p.clientX, y: p.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - start.x;
    const dy = p.clientY - start.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) next();
      else prev();
    }
  };

  const slide = slides[index];

  const variants = reduce
    ? { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } }
    : calm
    ? { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        enter: (d: number) => ({ opacity: 0, x: d * 40 }),
        center: { opacity: 1, x: 0 },
        exit: (d: number) => ({ opacity: 0, x: d * -40 }),
      };

  return (
    <div
      ref={rootRef}
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-surface-muted"
      aria-label={`${meta.title} — presentation`}
    >
      {/* progress */}
      <div className="absolute inset-x-0 top-0 z-30 h-1 bg-border/60">
        <motion.div
          className="h-full bg-accent"
          initial={false}
          animate={{ width: `${((index + 1) / total) * 100}%` }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        />
      </div>

      {/* stage area */}
      <div
        ref={areaRef}
        className="relative flex-1 overflow-hidden px-2 pb-[76px] pt-4 sm:px-6 sm:pt-6"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {scale > 0 && (
          <div className="absolute inset-0 flex items-center justify-center pb-[76px] pt-4 sm:pt-6">
            <div
              className="relative overflow-hidden rounded-xl shadow-2xl ring-1 ring-border"
              style={{ width: STAGE_W * scale, height: STAGE_H * scale }}
            >
              <AnimatePresence initial={false} custom={direction} mode="wait">
                <motion.div
                  key={slide.id}
                  custom={direction}
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: reduce ? 0 : 0.28, ease: 'easeOut' }}
                  className="absolute left-0 top-0 origin-top-left"
                  style={{ width: STAGE_W, height: STAGE_H, scale }}
                >
                  <DeckModeProvider value={{ mode: 'present', meta, index, total, calm, isAdmin }}>
                    <FcSlideRenderer slide={slide} />
                  </DeckModeProvider>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {notes && <DeckNotes slide={slide} index={index} total={total} onClose={() => setNotes(false)} />}
      </AnimatePresence>

      <DeckControls
        index={index}
        total={total}
        label={slide.label}
        clock={minutes ? <SlideClock key={slide.id} minutes={minutes[index]} /> : undefined}
        fullscreen={fullscreen}
        notesOpen={notes}
        printHref={allowPrint ? meta.printHref : undefined}
        onPrev={prev}
        onNext={next}
        onExit={exit}
        onOverview={() => setOverview(true)}
        onNotes={() => setNotes((v) => !v)}
        onFullscreen={toggleFullscreen}
      />

      <AnimatePresence>
        {overview && (
          <DeckOverview
            meta={meta}
            slides={slides}
            current={index}
            onSelect={(i) => {
              go(i);
              setOverview(false);
            }}
            onClose={() => setOverview(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
