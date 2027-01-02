// src/app/fc-batch01/class-03/groups/page.tsx — instructor's page of the virtual groups (real names)

import type { Metadata } from 'next';
import GroupMonitor from '@/components/fc-batch01/admin/GroupMonitor';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { CLASS03_ACTIVITY3, class03Meta, class03Slides } from '@/data/fc-batch01';
import { requireClass } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = { title: 'Groups · Class 03', robots: { index: false } };

// Admins and the teacher of this class only (checked on the server).
export default async function FcBatch01Class03GroupsPage() {
  const { access, cls } = await requireClass('class-03', 'open');
  const slide = class03Slides.findIndex((s) => s.kind === 'c3-designer') + 1;
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-8">
      <PresenterAccess allowed={cls.canOpen} />
      <GroupMonitor
        slug={CLASS03_ACTIVITY3.slug}
        heading={`${class03Meta.course} · ${class03Meta.batch}`}
        title="Research Designer: groups"
        slideHref={`/fc-batch01/class-03#${slide}`}
        joinPath={CLASS03_ACTIVITY3.joinPath}
        canReset={access.role !== 'teacher'}
      />
    </main>
  );
}
