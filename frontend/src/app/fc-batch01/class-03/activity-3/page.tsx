// src/app/fc-batch01/class-03/activity-3/page.tsx — QR target (Research Designer)

import type { Metadata } from 'next';
import DesignStudent from '@/components/fc-batch01/live/students/class-03/DesignStudent';
import { CLASS03_ACTIVITY3 } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 03 · Research Designer', robots: { index: false } };

export default function Page() {
  return <DesignStudent slug={CLASS03_ACTIVITY3.slug} heading="Research Foundation Course · Class 03" />;
}
