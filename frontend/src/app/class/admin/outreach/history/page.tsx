// frontend/src/app/class/admin/outreach/history/page.tsx

import { Suspense } from 'react';

import AdminFrame from '@/components/class/admin/AdminFrame';
import OutreachHistory from '@/components/class/outreach/OutreachHistory';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function OutreachHistoryPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <Suspense fallback={null}>
          <OutreachHistory />
        </Suspense>
      </AdminFrame>
    </ClassGuard>
  );
}
