// src/components/fc-batch01/slides/primitives/Illustrations.tsx
'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useIsPrint } from './DeckMode';

/**
 * Hand-drawn style SVG illustrations generated for Batch 01.
 * They use theme colours, so they work in light and dark mode,
 * and draw themselves in when the slide opens.
 */

type Kind = 'curiosity' | 'compass' | 'shield' | 'path';

function useDraw() {
  const isPrint = useIsPrint();
  const reduce = useReducedMotion();
  const still = isPrint || reduce;
  return (delay = 0, duration = 1.2) =>
    still
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration, delay, ease: 'easeInOut' as const },
        };
}

function usePop() {
  const isPrint = useIsPrint();
  const reduce = useReducedMotion();
  const still = isPrint || reduce;
  return (delay = 0) =>
    still
      ? {}
      : {
          initial: { scale: 0, opacity: 0 },
          animate: { scale: 1, opacity: 1 },
          transition: { type: 'spring' as const, stiffness: 260, damping: 18, delay },
        };
}

const stroke = 'rgb(var(--accent))';
const soft = 'rgb(var(--accent) / 0.12)';
const warm = 'rgb(var(--highlight))';
const line = 'rgb(var(--foreground-subtle) / 0.5)';

export function Illustration({ kind, size = 360 }: { kind: Kind; size?: number }) {
  switch (kind) {
    case 'curiosity':
      return <Curiosity size={size} />;
    case 'compass':
      return <Compass size={size} />;
    case 'shield':
      return <ShieldArt size={size} />;
    case 'path':
    default:
      return <PathArt size={size} />;
  }
}

/* A magnifying glass discovering a lit bulb, with orbiting ideas */
function Curiosity({ size }: { size: number }) {
  const draw = useDraw();
  const pop = usePop();
  return (
    <svg viewBox="0 0 360 360" width={size} height={size} fill="none">
      <circle cx="180" cy="180" r="150" fill={soft} />
      <motion.circle cx="180" cy="180" r="128" stroke={line} strokeDasharray="4 8" {...draw(0, 1.6)} />
      <motion.circle cx="160" cy="160" r="70" stroke={stroke} strokeWidth="10" {...draw(0.2)} />
      <motion.path d="M210 210 L268 268" stroke={stroke} strokeWidth="18" strokeLinecap="round" {...draw(0.6, 0.6)} />
      <motion.path
        d="M160 122a30 30 0 0 0-18 54c4 3 6 7 6 12h24c0-5 2-9 6-12a30 30 0 0 0-18-54Z"
        stroke={warm}
        strokeWidth="5"
        strokeLinejoin="round"
        {...draw(0.9)}
      />
      <motion.path d="M150 198h20M153 208h14" stroke={warm} strokeWidth="5" strokeLinecap="round" {...draw(1.3, 0.4)} />
      {[
        [58, 110, 0.9],
        [300, 96, 1.1],
        [318, 220, 1.3],
        [70, 262, 1.5],
      ].map(([x, y, d]) => (
        <motion.circle key={`${x}-${y}`} cx={x} cy={y} r="9" fill={stroke} {...pop(d)} />
      ))}
      <motion.path d="M132 104l-10-14M188 104l10-14M160 96V80" stroke={warm} strokeWidth="4" strokeLinecap="round" {...draw(1.5, 0.4)} />
    </svg>
  );
}

/* A compass whose needle settles on a target */
function Compass({ size }: { size: number }) {
  const draw = useDraw();
  const isPrint = useIsPrint();
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 360 360" width={size} height={size} fill="none">
      <circle cx="180" cy="180" r="150" fill={soft} />
      <motion.circle cx="180" cy="180" r="112" stroke={stroke} strokeWidth="8" {...draw(0)} />
      <motion.circle cx="180" cy="180" r="90" stroke={line} strokeDasharray="3 9" {...draw(0.3)} />
      {['N', 'E', 'S', 'W'].map((d, i) => {
        const a = (i * Math.PI) / 2 - Math.PI / 2;
        return (
          <text
            key={d}
            x={180 + Math.cos(a) * 136}
            y={186 + Math.sin(a) * 136}
            textAnchor="middle"
            fontSize="16"
            fontWeight="700"
            fill="rgb(var(--foreground-subtle))"
          >
            {d}
          </text>
        );
      })}
      <motion.g
        style={{ originX: '180px', originY: '180px' }}
        initial={isPrint || reduce ? false : { rotate: -140 }}
        animate={{ rotate: 35 }}
        transition={{ type: 'spring', stiffness: 40, damping: 7, delay: 0.4 }}
      >
        <path d="M180 92 L196 180 L180 196 L164 180 Z" fill={warm} />
        <path d="M180 268 L196 180 L180 164 L164 180 Z" fill="rgb(var(--foreground-subtle) / 0.45)" />
      </motion.g>
      <circle cx="180" cy="180" r="9" fill="rgb(var(--surface))" stroke={stroke} strokeWidth="4" />
    </svg>
  );
}

/* A shield with a check mark */
function ShieldArt({ size }: { size: number }) {
  const draw = useDraw();
  return (
    <svg viewBox="0 0 360 360" width={size} height={size} fill="none">
      <circle cx="180" cy="180" r="150" fill={soft} />
      <motion.path
        d="M180 70l92 34v66c0 58-40 102-92 120-52-18-92-62-92-120v-66l92-34Z"
        stroke={stroke}
        strokeWidth="10"
        strokeLinejoin="round"
        {...draw(0)}
      />
      <motion.path d="M140 182l28 28 54-58" stroke={warm} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" {...draw(0.8, 0.6)} />
    </svg>
  );
}

/* A winding road with milestones leading to a flag */
function PathArt({ size }: { size: number }) {
  const draw = useDraw();
  const pop = usePop();
  return (
    <svg viewBox="0 0 360 360" width={size} height={size} fill="none">
      <circle cx="180" cy="180" r="150" fill={soft} />
      <motion.path
        d="M60 300 C 140 300, 60 220, 150 210 S 260 200, 210 140 S 250 70, 290 70"
        stroke={stroke}
        strokeWidth="10"
        strokeLinecap="round"
        {...draw(0, 1.6)}
      />
      <motion.path
        d="M60 300 C 140 300, 60 220, 150 210 S 260 200, 210 140 S 250 70, 290 70"
        stroke="rgb(var(--surface))"
        strokeWidth="2"
        strokeDasharray="6 10"
        {...draw(0.3, 1.6)}
      />
      {[
        [60, 300, 0.2],
        [150, 210, 0.7],
        [210, 140, 1.1],
      ].map(([x, y, d]) => (
        <motion.circle key={`${x}`} cx={x} cy={y} r="12" fill="rgb(var(--surface))" stroke={stroke} strokeWidth="5" {...pop(d)} />
      ))}
      <motion.path d="M290 70V22" stroke={warm} strokeWidth="6" strokeLinecap="round" {...draw(1.4, 0.4)} />
      <motion.path d="M290 24h40l-10 12 10 12h-40" fill={warm} {...pop(1.7)} />
    </svg>
  );
}
