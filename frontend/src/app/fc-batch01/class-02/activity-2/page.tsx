// src/app/fc-batch01/class-02/activity-2/page.tsx — QR target of Activity 02

import type { Metadata } from 'next';
import QuizStudent from '@/components/fc-batch01/live/students/class-02/QuizStudent';
import { CLASS02_ACTIVITY2 } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Activity 02 · Name That Gap', robots: { index: false } };

export default function Page() {
  return (
    <QuizStudent
      slug={CLASS02_ACTIVITY2.slug}
      heading="Research Foundation Course · Class 02"
      sub="Activity 02 · Name That Gap"
      title="Name That Gap"
      prompt="Which type of research gap does each scenario describe?"
    />
  );
}
