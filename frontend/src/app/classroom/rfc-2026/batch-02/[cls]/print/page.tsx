// src/app/classroom/rfc-2026/batch-02/[cls]/print/page.tsx

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import FcPrintDeck from '@/components/fc-batch01/deck/FcPrintDeck';
import { B02_BASE, B02_COURSE_KEY, b02Class } from '@/data/rfc-2026-batch-02';
import { requireClass } from '@/lib/fc-batch01/server-access';

type Props = { params: Promise<{ cls: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = b02Class((await params).cls);
  return c ? { title: `${c.meta.session} (PDF): ${c.meta.title}`, robots: { index: false } } : {};
}

// Admins, and enrolled students once the class is over (checked on the server).
export default async function RfcBatch02PrintPage({ params }: Props) {
  const c = b02Class((await params).cls);
  if (!c) notFound();
  await requireClass(c.slug, 'download', B02_COURSE_KEY, B02_BASE);
  return <FcPrintDeck meta={c.meta} slides={c.slides} />;
}
