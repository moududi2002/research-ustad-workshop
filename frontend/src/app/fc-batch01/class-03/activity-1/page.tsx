// src/app/fc-batch01/class-03/activity-1/page.tsx — QR target (Design Match)

import type { Metadata } from 'next';
import SpeedStudent from '@/components/fc-batch01/live/students/class-03/SpeedStudent';
import { CLASS03_ACTIVITY1 } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 03 · Design Match', robots: { index: false } };

export default function Page() {
  return <SpeedStudent slug={CLASS03_ACTIVITY1.slug} heading="Research Foundation Course · Class 03" />;
}
