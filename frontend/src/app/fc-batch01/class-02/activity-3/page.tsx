// src/app/fc-batch01/class-02/activity-3/page.tsx — QR target of Activity 03 (one phone per group)

import type { Metadata } from 'next';
import DetectiveStudent from '@/components/fc-batch01/live/students/class-02/DetectiveStudent';
import { CLASS02_ACTIVITY3 } from '@/data/fc-batch01';
import { CLASS02_PAPERS } from '@/data/fc-batch01/class-02/paper-pack';

export const metadata: Metadata = { title: 'Activity 03 · Research Detective', robots: { index: false } };

export default function Page() {
  return (
    <DetectiveStudent
      slug={CLASS02_ACTIVITY3.slug}
      heading="Research Foundation Course · Class 02"
      papers={CLASS02_PAPERS}
    />
  );
}
