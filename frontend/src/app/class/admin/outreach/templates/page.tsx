// frontend/src/app/class/admin/outreach/templates/page.tsx

import { Suspense } from 'react';

import AdminFrame from '@/components/class/admin/AdminFrame';
import OutreachTemplates from '@/components/class/outreach/OutreachTemplates';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function OutreachTemplatesPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <Suspense fallback={null}>
          <OutreachTemplates />
        </Suspense>
      </AdminFrame>
    </ClassGuard>
  );
}
