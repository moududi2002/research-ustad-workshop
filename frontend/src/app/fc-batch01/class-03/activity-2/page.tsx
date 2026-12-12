// src/app/fc-batch01/class-03/activity-2/page.tsx — QR target (Fix the Questionnaire)

import type { Metadata } from 'next';
import FlawStudent from '@/components/fc-batch01/live/students/class-03/FlawStudent';
import { CLASS03_ACTIVITY2 } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 03 · Fix the Questionnaire', robots: { index: false } };

export default function Page() {
  return <FlawStudent slug={CLASS03_ACTIVITY2.slug} heading="Research Foundation Course · Class 03" />;
}
