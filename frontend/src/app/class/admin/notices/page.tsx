// frontend/src/app/class/admin/notices/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import NoticesManager from '@/components/class/engage/NoticesManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminNoticesPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <NoticesManager />
      </AdminFrame>
    </ClassGuard>
  );
}