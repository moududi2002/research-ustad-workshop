// src/components/fc-batch01/deck/SlideClock.tsx
'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Time on the current slide against its planned minutes. Restarts with its key. */
export default function SlideClock({ minutes }: { minutes: number }) {
  const [secs, setSecs] = useState(0);

  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setSecs(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const over = secs > minutes * 60;
  return (
    <span
      title={`Planned: ${minutes} min`}
      className={cn('px-2 font-mono text-[12px] font-semibold tabular-nums', over ? 'text-danger' : 'text-foreground-muted')}
    >
      {mmss(secs)}
      <span className="text-foreground-subtle"> / {minutes}:00</span>
    </span>
  );
}
