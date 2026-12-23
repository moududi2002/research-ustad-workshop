// src/components/usa-undergrad/kit.tsx
'use client';

// Building blocks of the workshop slides: the 1280×720 stage with the flight
// line at the bottom, entrance motion, drawn paths and the small plane.
// Printing, the overview, "calm" motion (Classroom Management) and the
// system's reduced-motion setting all show the finished slide at once.

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import { PiAirplaneFill } from 'react-icons/pi';
import { STAGE_H, STAGE_W } from '@/components/fc-batch01/slides/primitives/SlideFrame';
import { useDeckMode } from '@/components/fc-batch01/slides/primitives/DeckMode';
import { USA_STOPS, type UsaSlide } from '@/data/usa-undergrad/slides';
import { cn } from '@/lib/utils';

export const EASE = [0.22, 1, 0.36, 1] as const;

/** true: draw the finished state, no motion. */
export function useStill() {
  const { mode, calm } = useDeckMode();
  const reduce = useReducedMotion();
  return mode === 'print' || Boolean(calm) || Boolean(reduce);
}

const FROM = {
  up: { opacity: 0, y: 22 },
  left: { opacity: 0, x: -36 },
  right: { opacity: 0, x: 36 },
  pop: { opacity: 0, scale: 0.6 },
  stamp: { opacity: 0, scale: 1.9 },
  fade: { opacity: 0 },
} as const;

export function In({
  children,
  delay = 0,
  from = 'up',
  className,
  style,
}: {
  children: ReactNode;
  delay?: number;
  from?: keyof typeof FROM;
  className?: string;
  style?: CSSProperties;
}) {
  const still = useStill();
  if (still) return <div className={className} style={style}>{children}</div>;
  const spring = from === 'pop' || from === 'stamp';
  return (
    <motion.div
      className={className}
      style={style}
      initial={FROM[from]}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={
        spring
          ? { type: 'spring', stiffness: from === 'stamp' ? 520 : 380, damping: from === 'stamp' ? 26 : 20, delay }
          : { duration: 0.55, delay, ease: EASE }
      }
    >
      {children}
    </motion.div>
  );
}

/** An SVG path that draws itself. */
export function Draw({
  d,
  delay = 0,
  duration = 1.4,
  ...props
}: { d: string; delay?: number; duration?: number; stroke?: string; strokeWidth?: number; strokeLinecap?: 'round'; fill?: string; opacity?: number }) {
  const still = useStill();
  if (still) return <path d={d} fill="none" {...props} />;
  return (
    <motion.path
      d={d}
      fill="none"
      {...props}
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration, delay, ease: 'easeInOut' }}
    />
  );
}

/** A plane that flies along `d` (stage pixels of its positioned parent). */
export function FlyingPlane({
  d,
  delay = 0,
  duration = 1.4,
  size = 40,
  className,
}: {
  d: string;
  delay?: number;
  duration?: number;
  size?: number;
  className?: string;
}) {
  const still = useStill();
  const style = { offsetPath: `path("${d}")`, offsetRotate: 'auto', width: size, height: size } as CSSProperties;
  const plane = <PiAirplaneFill className="h-full w-full rotate-90" aria-hidden />;
  if (still) return <div className={cn('absolute left-0 top-0', className)} style={{ ...style, offsetDistance: '100%' } as CSSProperties}>{plane}</div>;
  return (
    <motion.div
      className={cn('absolute left-0 top-0', className)}
      style={style}
      initial={{ offsetDistance: '0%' }}
      animate={{ offsetDistance: '100%' }}
      transition={{ duration, delay, ease: 'easeInOut' }}
    >
      {plane}
    </motion.div>
  );
}

/** A number that counts to its value, and from the old to a new value. */
export function useCount(value: number, delay = 0, duration = 0.9) {
  const still = useStill();
  const [shown, setShown] = useState(still ? value : 0);
  useEffect(() => {
    if (still) {
      setShown(value);
      return;
    }
    let from = 0;
    setShown((v) => {
      from = v;
      return v;
    });
    const c = animate(from, value, { delay: from === 0 ? delay : 0, duration: from === 0 ? duration : 0.35, ease: 'easeOut', onUpdate: setShown });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, still]);
  return Math.round(shown);
}

export const usd = (n: number) => `$${n.toLocaleString('en-US')}`;

/** The one sentence to remember, at the bottom of a slide. */
export function Takeaway({ children, delay = 0.9, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <In delay={delay} className={className}>
      <p className="text-[24px] font-semibold leading-snug text-[var(--u-rust)]">{children}</p>
    </In>
  );
}

/** Interactive / Live demo mark next to the title. */
function Tag({ children }: { children: ReactNode }) {
  return (
    <In from="pop" delay={0.2} className="shrink-0">
      <span className="flex items-center gap-2 rounded-full bg-[var(--u-sun)] px-4 py-1.5 text-[17px] font-bold text-[#1d3048]">
        <span className="h-2.5 w-2.5 rounded-full bg-[#a84a35]" aria-hidden />
        {children}
      </span>
    </In>
  );
}

export function Stage({
  slide,
  tone = 'day',
  tag,
  title,
  bare,
  overlay,
  children,
}: {
  slide: UsaSlide;
  tone?: 'day' | 'night';
  tag?: string;
  /** replaces the slide title in the header; null = no header */
  title?: ReactNode | null;
  /** no flight line */
  bare?: boolean;
  overlay?: ReactNode;
  children: ReactNode;
}) {
  const { index, total } = useDeckMode();
  return (
    <div
      data-fc-stage
      data-tone={tone}
      className="usa-stage relative overflow-hidden"
      style={{ width: STAGE_W, height: STAGE_H }}
    >
      {title !== null && (
        <header className="absolute inset-x-16 top-10 z-10 flex items-center justify-between gap-8">
          <In from="left" className="min-w-0">
            <h2 className="text-[42px] leading-[1.1]">{title ?? slide.title}</h2>
          </In>
          {tag && <Tag>{tag}</Tag>}
        </header>
      )}
      {children}
      {!bare && <FlightLine slide={slide} index={index} total={total} />}
      {overlay}
    </div>
  );
}

const LINE_X = 64;
const LINE_W = 1056;

function FlightLine({ slide, index, total }: { slide: UsaSlide; index: number; total: number }) {
  const still = useStill();
  const last = USA_STOPS.length - 1;
  const at = (leg: number) => (leg / last) * LINE_W;
  const from = at(slide.leg?.from ?? 0);
  const to = at(slide.leg?.to ?? 0);
  const move = { duration: 0.9, delay: 0.25, ease: EASE };

  return (
    <footer className="absolute inset-x-0 bottom-0 z-10 h-[62px]">
      <div className="absolute top-[14px] h-[3px] rounded-full bg-[var(--u-line)]" style={{ left: LINE_X, width: LINE_W }} />
      <motion.div
        className="absolute top-[14px] h-[3px] rounded-full bg-[var(--u-rust)]"
        style={{ left: LINE_X }}
        initial={{ width: still ? to : from }}
        animate={{ width: to }}
        transition={still ? { duration: 0 } : move}
      />
      {USA_STOPS.map((s, i) => {
        const on = i <= Math.floor((slide.leg?.to ?? 0) + 1e-6);
        const here = i === slide.stop;
        return (
          <div key={s} className="absolute top-[10px]" style={{ left: LINE_X + at(i) }}>
            <span
              className="absolute -left-[5.5px] top-0 h-[11px] w-[11px] rounded-full border-[3px]"
              style={{ borderColor: on ? 'var(--u-rust)' : 'var(--u-line)', background: on ? 'var(--u-rust)' : 'var(--u-bg)' }}
            />
            <span
              className={cn(
                'absolute top-[18px] whitespace-nowrap text-[14px]',
                i === 0 ? 'left-0 -translate-x-1' : i === last ? 'right-0 translate-x-10' : '-translate-x-1/2',
                here ? 'font-bold text-[var(--u-ink)]' : 'font-medium text-[var(--u-mute)]',
              )}
            >
              {s}
            </span>
          </div>
        );
      })}
      <motion.div
        className="absolute top-[3px] -ml-[13px] h-[26px] w-[26px] text-[var(--u-ink)]"
        style={{ left: LINE_X }}
        initial={{ x: still ? to : from }}
        animate={{ x: to }}
        transition={still ? { duration: 0 } : move}
      >
        <PiAirplaneFill className="h-full w-full rotate-90" aria-hidden />
      </motion.div>
      <span className="absolute right-10 top-[6px] text-[14px] font-semibold tabular-nums text-[var(--u-mute)]">
        {index + 1}/{total}
      </span>
    </footer>
  );
}
