// src/app/fc-batch01/class-04/join/page.tsx — QR target (Ice-breaker)

import type { Metadata } from 'next';
import MindStudent from '@/components/fc-batch01/live/students/class-04/MindStudent';
import { CLASS04_ICEBREAKER } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 04 · Ice-breaker', robots: { index: false } };

export default function Page() {
  return <MindStudent slug={CLASS04_ICEBREAKER.slug} heading="Research Foundation Course · Class 04" />;
}
