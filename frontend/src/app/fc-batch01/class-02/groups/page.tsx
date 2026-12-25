// src/app/fc-batch01/class-02/groups/page.tsx — instructor's page of the virtual groups (real names)

import type { Metadata } from 'next';
import GroupMonitor from '@/components/fc-batch01/admin/GroupMonitor';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { CLASS02_ACTIVITY3, class02Meta, class02Slides } from '@/data/fc-batch01';
import { requireClass } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = { title: 'Groups · Class 02', robots: { index: false } };

// Admins and the teacher of this class only (checked on the server).
export default async function FcBatch01Class02GroupsPage() {
  const { access, cls } = await requireClass('class-02', 'open');
  const slide = class02Slides.findIndex((s) => s.kind === 'c2-detective') + 1;
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-8">
      <PresenterAccess allowed={cls.canOpen} />
      <GroupMonitor
        slug={CLASS02_ACTIVITY3.slug}
        heading={`${class02Meta.course} · ${class02Meta.batch}`}
        title="Research Detective: groups"
        slideHref={`/fc-batch01/class-02#${slide}`}
        joinPath={CLASS02_ACTIVITY3.joinPath}
        canReset={access.role !== 'teacher'}
      />
    </main>
  );
}
