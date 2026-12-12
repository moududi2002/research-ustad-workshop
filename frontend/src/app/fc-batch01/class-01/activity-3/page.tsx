// src/app/fc-batch01/class-01/activity-3/page.tsx — students reach this from the QR on Activity 3

import type { Metadata } from 'next';
import Activity3Student from '@/components/fc-batch01/live/students/Activity3Student';
import { CLASS01_ACTIVITY3 } from '@/data/fc-batch01/class-01/activities';

export const metadata: Metadata = { title: 'Activity 03 · Map Your Research Goal', robots: { index: false } };

export default function Page() {
  return <Activity3Student slug={CLASS01_ACTIVITY3.slug} heading="Research Foundation Course · Class 01" />;
}
