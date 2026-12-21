// src/app/classroom/rfc-2026/batch-02/[cls]/[page]/page.tsx
//
// Student pages opened from the QR codes (join / activity-N), no login.
// Same pages as Batch-01; the live client turns their fc-batch01 slugs into
// Batch-02 slugs on this address (lib/fc-batch01/live-scope.ts).
// Class 01 Part 1: ice-breaker + Activity 1; Part 2: FINER Check + Activity 3.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

type PageModule = { default: () => React.ReactNode; metadata?: Metadata };

const PAGES: Record<string, () => Promise<PageModule>> = {
  'class-01-part-1/join': () => import('@/app/fc-batch01/class-01/join/page'),
  'class-01-part-1/activity-1': () => import('@/app/fc-batch01/class-01/activity-1/page'),
  'class-01-part-2/activity-2': () => import('@/app/fc-batch01/class-01/activity-2/page'),
  'class-01-part-2/activity-3': () => import('@/app/fc-batch01/class-01/activity-3/page'),
  'class-02/join': () => import('@/app/fc-batch01/class-02/join/page'),
  'class-02/activity-1': () => import('@/app/fc-batch01/class-02/activity-1/page'),
  'class-02/activity-2': () => import('@/app/fc-batch01/class-02/activity-2/page'),
  'class-02/activity-3': () => import('@/app/fc-batch01/class-02/activity-3/page'),
  'class-03/join': () => import('@/app/fc-batch01/class-03/join/page'),
  'class-03/activity-1': () => import('@/app/fc-batch01/class-03/activity-1/page'),
  'class-03/activity-2': () => import('@/app/fc-batch01/class-03/activity-2/page'),
  'class-03/activity-3': () => import('@/app/fc-batch01/class-03/activity-3/page'),
  'class-04/join': () => import('@/app/fc-batch01/class-04/join/page'),
  'class-04/activity-1': () => import('@/app/fc-batch01/class-04/activity-1/page'),
  'class-04/activity-2': () => import('@/app/fc-batch01/class-04/activity-2/page'),
  'class-05/join': () => import('@/app/fc-batch01/class-05/join/page'),
  'class-05/activity-1': () => import('@/app/fc-batch01/class-05/activity-1/page'),
  'class-05/activity-2': () => import('@/app/fc-batch01/class-05/activity-2/page'),
  'class-05/activity-3': () => import('@/app/fc-batch01/class-05/activity-3/page'),
};

type Props = { params: Promise<{ cls: string; page: string }> };

const load = async (params: Props['params']) => {
  const { cls, page } = await params;
  return Object.prototype.hasOwnProperty.call(PAGES, `${cls}/${page}`) ? PAGES[`${cls}/${page}`]() : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const mod = await load(params);
  return mod?.metadata ?? {};
}

export default async function RfcBatch02StudentPage({ params }: Props) {
  const mod = await load(params);
  if (!mod) notFound();
  const Page = mod.default;
  return <Page />;
}
