// src/app/fc-batch01/class-04/activity-1/page.tsx — QR target (You Are the Model)

import type { Metadata } from 'next';
import ClassifierStudent from '@/components/fc-batch01/live/students/class-04/ClassifierStudent';
import { CLASS04_ACTIVITY1 } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 04 · You Are the Model', robots: { index: false } };

export default function Page() {
  return <ClassifierStudent slug={CLASS04_ACTIVITY1.slug} heading="Research Foundation Course · Class 04" />;
}
