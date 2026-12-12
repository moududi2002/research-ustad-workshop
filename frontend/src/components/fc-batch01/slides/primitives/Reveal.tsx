// src/components/fc-batch01/slides/primitives/Reveal.tsx
'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';
import { useIsPrint } from './DeckMode';

interface Props {
  children: ReactNode;
  /** seconds */
  delay?: number;
  /** entrance direction */
  from?: 'up' | 'left' | 'right' | 'none' | 'scale';
  className?: string;
  style?: CSSProperties;
  as?: 'div' | 'li' | 'span';
}

const offsets = {
  up: { y: 16 },
  left: { x: -20 },
  right: { x: 20 },
  none: {},
  scale: { scale: 0.92 },
} as const;

/**
 * Entrance animation used by every Batch-01 slide.
 * In print mode it renders a plain element so PDFs show final state.
 */
export default function Reveal({
  children,
  delay = 0,
  from = 'up',
  className,
  style,
  as = 'div',
}: Props) {
  const isPrint = useIsPrint();
  const reduce = useReducedMotion();

  if (isPrint) {
    const Tag = as;
    return (
      <Tag className={className} style={style}>
        {children}
      </Tag>
    );
  }

  const MotionTag = as === 'li' ? motion.li : as === 'span' ? motion.span : motion.div;

  return (
    <MotionTag
      className={className}
      style={style}
      initial={reduce ? { opacity: 0 } : { opacity: 0, ...offsets[from] }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </MotionTag>
  );
}
