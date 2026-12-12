// src/app/fc-batch01/class-04/activity-2/page.tsx — QR target (Dataset → Evaluation)

import type { Metadata } from 'next';
import BuilderStudent from '@/components/fc-batch01/live/students/class-04/BuilderStudent';
import { CLASS04_ACTIVITY2 } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 04 · Dataset to Evaluation', robots: { index: false } };

export default function Page() {
  return <BuilderStudent slug={CLASS04_ACTIVITY2.slug} heading="Research Foundation Course · Class 04" />;
}
