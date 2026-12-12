// src/app/fc-batch01/class-01/join/page.tsx
//
// Students reach this page from the QR code on the ice-breaker slide.

import type { Metadata } from 'next';
import StudentJoin from '@/components/fc-batch01/live/StudentJoin';
import { CLASS01_ICEBREAKER_SLUG } from '@/data/fc-batch01';

export const metadata: Metadata = {
  title: 'Class 01 · Live ice-breaker',
  robots: { index: false },
};

export default function FcBatch01Class01JoinPage() {
  return (
    <StudentJoin
      slug={CLASS01_ICEBREAKER_SLUG}
      heading="Research Foundation Course · Class 01"
    />
  );
}
