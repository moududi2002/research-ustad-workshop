// src/app/fc-batch01/class-01/activity-2/page.tsx — students reach this from the QR on Activity 2

import type { Metadata } from 'next';
import Activity2Student from '@/components/fc-batch01/live/students/Activity2Student';
import { CLASS01_ACTIVITY2 } from '@/data/fc-batch01/class-01/activities';

export const metadata: Metadata = { title: 'Activity 02 · FINER Check', robots: { index: false } };

export default function Page() {
  return <Activity2Student slug={CLASS01_ACTIVITY2.slug} heading="Research Foundation Course · Class 01" />;
}
