// src/app/fc-batch01/class-05/activity-3/page.tsx — QR target (Build a workflow)

import type { Metadata } from 'next';
import FormStudent from '@/components/fc-batch01/live/students/class-05/FormStudent';
import { CLASS05_ACTIVITY3 } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 05 · Build a Workflow', robots: { index: false } };

export default function Page() {
  return (
    <FormStudent
      slug={CLASS05_ACTIVITY3.slug}
      heading="Research Foundation Course · Class 05"
      sub="Activity 03 · AI-assisted workflow"
      waiting="Your group will run the AI-assisted workflow and fill in a short worksheet here."
    />
  );
}
