// src/app/classroom/rfc-2026/batch-02/[cls]/page.tsx — slides of one Batch-02 class

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import FcDeck from '@/components/fc-batch01/deck/FcDeck';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { B02_BASE, B02_COURSE_KEY, b02Class } from '@/data/rfc-2026-batch-02';
import { requireClass } from '@/lib/fc-batch01/server-access';

type Props = { params: Promise<{ cls: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = b02Class((await params).cls);
  if (!c) return {};
  return {
    title: `${c.meta.session}: ${c.meta.title}`,
    description: `${c.meta.course} · ${c.meta.batch} — ${c.meta.title}`,
  };
}

// Admins and the teacher of this class only (checked on the server).
export default async function RfcBatch02ClassPage({ params }: Props) {
  const c = b02Class((await params).cls);
  if (!c) notFound();
  const { cls } = await requireClass(c.slug, 'open', B02_COURSE_KEY, B02_BASE);
  return (
    <>
      <PresenterAccess allowed={cls.canOpen} />
      <FcDeck meta={c.meta} slides={c.slides} allowPrint={cls.canDownload} />
    </>
  );
}
