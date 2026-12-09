// frontend/src/app/class/admin/enrollments/page.tsx

import { Suspense } from 'react';

import AdminFrame from '@/components/class/admin/AdminFrame';
import EnrollmentsManager from '@/components/class/admin/academic/EnrollmentsManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function EnrollmentsPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <Suspense fallback={null}>
          <EnrollmentsManager />
        </Suspense>
      </AdminFrame>
    </ClassGuard>
  );
}