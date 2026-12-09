// frontend/src/app/class/admin/batches/[batchId]/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import CurriculumManager from '@/components/class/admin/academic/CurriculumManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function BatchCurriculumPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <CurriculumManager />
      </AdminFrame>
    </ClassGuard>
  );
}