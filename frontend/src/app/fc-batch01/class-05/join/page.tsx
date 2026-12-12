// src/app/fc-batch01/class-05/join/page.tsx — QR target (Ice-breaker)

import type { Metadata } from 'next';
import RankStudent from '@/components/fc-batch01/live/students/class-05/RankStudent';
import { CLASS05_ICEBREAKER } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 05 · Ice-breaker', robots: { index: false } };

export default function Page() {
  return <RankStudent slug={CLASS05_ICEBREAKER.slug} heading="Research Foundation Course · Class 05" sub="Ice-breaker · Can AI help you research?" />;
}
