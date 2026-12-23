// frontend/src/components/usa-workshop/BoardingRoute.tsx
//
// Top of the boarding-pass card: a plane flies once from Dhaka to the USA
// when the card comes into view.

'use client';

import { useRef } from 'react';
import { useInView } from 'framer-motion';

import { PLANE_PATH, flownPath, planeTransform, type Curve } from './flight';
import { useFlight } from './useFlight';

const ARC: Curve = [
  [16, 78],
  [90, 4],
  [230, 4],
  [304, 78],
];
const SCALE = 1.35;

export default function BoardingRoute() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const { plane, trail } = useFlight(ARC, seen ? 1 : 0, { duration: 2.6, scale: SCALE });

  return (
    <div ref={ref}>
      <svg viewBox="0 0 320 96" className="w-full" aria-hidden="true">
        <path d={flownPath(ARC, 1)} fill="none" stroke="#9DB1C4" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        <path ref={trail} d={flownPath(ARC, 0)} fill="none" stroke="#B07468" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx={ARC[0][0]} cy={ARC[0][1]} r="5" fill="#263D55" />
        <circle cx={ARC[3][0]} cy={ARC[3][1]} r="5" fill="#B07468" />
        <g ref={plane} transform={planeTransform(ARC, 0, SCALE)}>
          <path d={PLANE_PATH} fill="#263D55" stroke="#EAF0F6" strokeWidth="1" />
        </g>
      </svg>
      <div className="mt-1 flex items-end justify-between gap-4">
        <p>
          <span className="block text-sm text-slate-600">From</span>
          <span className="font-display text-2xl font-extrabold">Bangladesh</span>
        </p>
        <p className="text-right">
          <span className="block text-sm text-slate-600">To</span>
          <span className="font-display text-2xl font-extrabold">USA</span>
        </p>
      </div>
    </div>
  );
}
