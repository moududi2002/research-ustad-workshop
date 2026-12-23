// src/components/usa-undergrad/live/student-kit.tsx
'use client';

import { Card } from '@/components/fc-batch01/live/students/StudentShell';

export const USA_SHELL = { heading: 'Undergraduate Study in the USA', footer: 'Research Ustad' };

export function TurnedOff() {
  return (
    <Card>
      <h1 className="font-serif text-xl">This activity is not open</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-foreground-muted">Follow the slides on the big screen. The host will tell you when to use your phone.</p>
    </Card>
  );
}
