// src/app/fc-batch01/class-01/activity-1/page.tsx — students reach this from the QR on Activity 1

import type { Metadata } from 'next';
import Activity1Student from '@/components/fc-batch01/live/students/Activity1Student';
import { CLASS01_ACTIVITY1 } from '@/data/fc-batch01/class-01/activities';

export const metadata: Metadata = { title: 'Activity 01 · Search or Research?', robots: { index: false } };

export default function Page() {
  return <Activity1Student slug={CLASS01_ACTIVITY1.slug} heading="Research Foundation Course · Class 01" />;
}
