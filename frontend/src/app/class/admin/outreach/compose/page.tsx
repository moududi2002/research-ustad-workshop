// frontend/src/app/class/admin/outreach/compose/page.tsx

import { Suspense } from 'react';

import AdminFrame from '@/components/class/admin/AdminFrame';
import OutreachComposer from '@/components/class/outreach/OutreachComposer';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function OutreachComposePage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <Suspense fallback={null}>
          <OutreachComposer />
        </Suspense>
      </AdminFrame>
    </ClassGuard>
  );
}
