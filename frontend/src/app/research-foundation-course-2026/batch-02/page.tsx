// frontend/src/app/research-foundation-course-2026/batch-02/page.tsx
//
// Research Foundation Course-2026, Batch-02: course details, full module
// (schedule, topics, speakers) and the routine download on one page.

import type { Metadata } from 'next';

import Batch02CoursePage from '@/components/batch-02/Batch02CoursePage';
import { BATCH02_BASE_PATH, BATCH02_COURSE } from '@/data/researchFoundationCourseBatch02';

export const metadata: Metadata = {
  title: 'Research Foundation Course-2026 · Batch-02 | Research Ustad',
  description: BATCH02_COURSE.summary,
  alternates: { canonical: BATCH02_BASE_PATH },
  openGraph: {
    title: 'Research Foundation Course-2026 · Batch-02',
    description: BATCH02_COURSE.summary,
    url: BATCH02_BASE_PATH,
    type: 'website',
  },
};

export default function Page() {
  return <Batch02CoursePage />;
}
