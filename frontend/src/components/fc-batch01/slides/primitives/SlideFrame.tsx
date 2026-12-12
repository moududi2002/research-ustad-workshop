// src/components/fc-batch01/slides/primitives/SlideFrame.tsx
'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useDeckMode } from './DeckMode';
import Reveal from './Reveal';

export const STAGE_W = 1280;
export const STAGE_H = 720;

interface Props {
  eyebrow?: string;
  title?: ReactNode;
  /** optional element placed to the right of the heading */
  aside?: ReactNode;
  children: ReactNode;
  /** hide header/footer chrome (cover, section slides) */
  bare?: boolean;
  /** skip the eyebrow/title header but keep the footer */
  noHeader?: boolean;
  /** rendered over the whole 1280×720 canvas (modals inside a slide) */
  overlay?: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/**
 * The fixed 1280 × 720 canvas every Batch-01 slide is drawn on.
 * The deck scales this canvas to fit the screen; the print view
 * renders it 1:1 (13.333in × 7.5in at 96 dpi).
 */
export default function SlideFrame({
  eyebrow,
  title,
  aside,
  children,
  bare = false,
  noHeader = false,
  overlay,
  className,
  bodyClassName,
}: Props) {
  const { meta, index, total } = useDeckMode();

  return (
    <div
      data-fc-stage
      className={cn(
        'relative flex flex-col overflow-hidden bg-background text-foreground',
        className,
      )}
      style={{ width: STAGE_W, height: STAGE_H }}
    >
      {!bare && <Backdrop />}

      {bare ? (
        children
      ) : (
        <>
          {!noHeader && (
          <header className="relative z-10 flex items-end justify-between gap-8 px-16 pt-11">
            <div className="min-w-0">
              {eyebrow && (
                <Reveal from="left">
                  <p className="flex items-center gap-2.5 text-[13px] font-semibold uppercase tracking-[0.2em] text-accent">
                    <span className="h-px w-8 bg-accent" />
                    {eyebrow}
                  </p>
                </Reveal>
              )}
              {title && (
                <Reveal delay={0.05}>
                  <h2 className="mt-3 max-w-[960px] font-serif text-[40px] font-medium leading-[1.12] tracking-tight text-foreground">
                    {title}
                  </h2>
                </Reveal>
              )}
            </div>
            {aside}
          </header>
          )}

          <div
            className={cn(
              'relative z-10 min-h-0 flex-1 px-16 pb-4 pt-7',
              bodyClassName,
            )}
          >
            {children}
          </div>

          <footer className="relative z-10 flex h-12 items-center justify-between border-t border-border/70 px-16 text-[12px] text-foreground-subtle">
            <span className="flex items-center gap-2.5">
              <Image
                src="/RU_logo.png"
                alt=""
                width={18}
                height={18}
                className="rounded-sm object-contain"
              />
              {meta.course} · {meta.batch} · {meta.session}
            </span>
            <span className="font-mono tabular-nums">
              {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
          </footer>
        </>
      )}
      {overlay}
    </div>
  );
}

/** Quiet decorative background shared by all content slides. */
function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute -right-40 -top-48 h-[460px] w-[460px] rounded-full bg-accent/[0.07] blur-3xl" />
      <div className="absolute -bottom-56 -left-40 h-[420px] w-[420px] rounded-full bg-highlight/[0.05] blur-3xl" />
      <svg className="absolute right-10 top-10 opacity-[0.35]" width="120" height="120">
        <defs>
          <pattern id="fc-dots" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1.5" fill="rgb(var(--border))" />
          </pattern>
        </defs>
        <rect width="120" height="120" fill="url(#fc-dots)" />
      </svg>
    </div>
  );
}
