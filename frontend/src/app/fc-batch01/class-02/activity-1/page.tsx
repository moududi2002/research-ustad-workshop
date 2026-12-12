// src/app/fc-batch01/class-02/activity-1/page.tsx — QR target of Activity 01

import type { Metadata } from 'next';
import QuizStudent from '@/components/fc-batch01/live/students/class-02/QuizStudent';
import { CLASS02_ACTIVITY1 } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Activity 01 · Area, Problem or Topic?', robots: { index: false } };

export default function Page() {
  return (
    <QuizStudent
      slug={CLASS02_ACTIVITY1.slug}
      heading="Research Foundation Course · Class 02"
      sub="Activity 01 · Area, Problem or Topic?"
      title="Area, Problem or Topic?"
      prompt="Is it a broad field, a specific issue, or a focused research title?"
    />
  );
}
