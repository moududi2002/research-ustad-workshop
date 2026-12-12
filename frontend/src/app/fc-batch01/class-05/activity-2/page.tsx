// src/app/fc-batch01/class-05/activity-2/page.tsx — QR target (Citation Detective)

import type { Metadata } from 'next';
import ClassifierStudent from '@/components/fc-batch01/live/students/class-04/ClassifierStudent';
import { CLASS05_ACTIVITY2 } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 05 · Citation Detective', robots: { index: false } };

export default function Page() {
  return (
    <ClassifierStudent
      slug={CLASS05_ACTIVITY2.slug}
      heading="Research Foundation Course · Class 05"
      copy={{
        sub: 'Activity 02 · Citation Detective',
        waiting: 'An AI assistant suggested 8 references. You will decide which ones are safe to cite.',
        title: 'Would you cite this?',
        intro: 'Use Google Scholar or doi.org to check each reference. Some are invented or have wrong details.',
        unit: 'Reference',
        mono: false,
      }}
    />
  );
}
