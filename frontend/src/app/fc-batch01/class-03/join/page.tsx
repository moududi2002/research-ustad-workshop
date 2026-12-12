// src/app/fc-batch01/class-03/join/page.tsx — QR target (Ice-breaker)

import type { Metadata } from 'next';
import PathStudent from '@/components/fc-batch01/live/students/class-03/PathStudent';
import { CLASS03_ICEBREAKER } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 03 · Ice-breaker', robots: { index: false } };

export default function Page() {
  return <PathStudent slug={CLASS03_ICEBREAKER.slug} heading="Research Foundation Course · Class 03" />;
}
