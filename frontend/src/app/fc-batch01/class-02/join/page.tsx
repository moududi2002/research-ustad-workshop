// src/app/fc-batch01/class-02/join/page.tsx — QR target of the Class 02 ice-breaker

import type { Metadata } from 'next';
import StudentJoin from '@/components/fc-batch01/live/StudentJoin';
import { CLASS02_ICEBREAKER } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 02 · Live ice-breaker', robots: { index: false } };

export default function Page() {
  return <StudentJoin slug={CLASS02_ICEBREAKER.slug} heading="Research Foundation Course · Class 02" />;
}
