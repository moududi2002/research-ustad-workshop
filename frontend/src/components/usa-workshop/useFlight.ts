// frontend/src/components/usa-workshop/useFlight.ts

'use client';

import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

import { flownPath, planeTransform, type Curve } from './flight';

/**
 * Flies the plane along `curve` to `target` (0 to 1) whenever it changes.
 * Writes to the SVG directly, so nothing re-renders on each frame.
 */
export function useFlight(curve: Curve, target: number, { duration, scale }: { duration: number; scale: number }) {
  const plane = useRef<SVGGElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const position = useRef(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const controls = animate(position.current, target, {
      duration: reduced ? 0 : duration,
      ease: [0.45, 0, 0.2, 1],
      onUpdate: (t) => {
        position.current = t;
        plane.current?.setAttribute('transform', planeTransform(curve, t, scale));
        trail.current?.setAttribute('d', flownPath(curve, t));
      },
    });
    return () => controls.stop();
  }, [curve, target, duration, scale, reduced]);

  return { plane, trail };
}
