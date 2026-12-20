// frontend/src/app/class/admin/batch-management/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import BatchManager from '@/components/class/batch-management/BatchManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function BatchManagementPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <BatchManager />
      </AdminFrame>
    </ClassGuard>
  );
}
