// src/app/fc-batch01/class-05/activity-1/page.tsx — QR target (Prompt Lab)

import type { Metadata } from 'next';
import PromptStudent from '@/components/fc-batch01/live/students/class-05/PromptStudent';
import { CLASS05_ACTIVITY1 } from '@/data/fc-batch01';

export const metadata: Metadata = { title: 'Class 05 · Prompt Lab', robots: { index: false } };

export default function Page() {
  return <PromptStudent slug={CLASS05_ACTIVITY1.slug} heading="Research Foundation Course · Class 05" />;
}
