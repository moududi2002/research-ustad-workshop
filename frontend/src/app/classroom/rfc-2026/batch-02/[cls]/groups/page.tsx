// src/app/classroom/rfc-2026/batch-02/[cls]/groups/page.tsx — instructor's page of the virtual groups (real names)

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import GroupMonitor from '@/components/fc-batch01/admin/GroupMonitor';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { B02_BASE, B02_COURSE_KEY, b02Class } from '@/data/rfc-2026-batch-02';
import { requireClass } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = { title: 'Groups', robots: { index: false } };

type Props = { params: Promise<{ cls: string }> };

// Admins and the teacher of this class only (checked on the server).
export default async function RfcBatch02GroupsPage({ params }: Props) {
  const c = b02Class((await params).cls);
  const index = c ? c.slides.findIndex((s) => s.kind === 'c2-detective' || s.kind === 'c3-designer') : -1;
  const slide = c?.slides[index];
  if (!c || (slide?.kind !== 'c2-detective' && slide?.kind !== 'c3-designer') || !slide.live) notFound();
  const { access, cls } = await requireClass(c.slug, 'open', B02_COURSE_KEY, B02_BASE);
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-8">
      <PresenterAccess allowed={cls.canOpen} />
      <GroupMonitor
        slug={slide.live.slug}
        heading={`${c.meta.course} · ${c.meta.batch}`}
        title={slide.kind === 'c3-designer' ? 'Research Designer: groups' : 'Research Detective: groups'}
        slideHref={`${B02_BASE}/${c.slug}#${index + 1}`}
        joinPath={slide.live.joinPath}
        canReset={access.role !== 'teacher'}
      />
    </main>
  );
}
