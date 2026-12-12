// src/components/fc-batch01/deck/useStageScale.ts
'use client';

import { useEffect, useRef, useState } from 'react';
import { STAGE_H, STAGE_W } from '../slides/primitives/SlideFrame';

/** Returns a ref for the available area and the scale that fits a 16:9 stage into it. */
export function useStageScale<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      setScale(Math.max(0.1, Math.min(width / STAGE_W, height / STAGE_H)));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { ref, scale };
}
