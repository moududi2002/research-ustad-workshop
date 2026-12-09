// frontend/src/app/class/admin/resources/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import ResourcesManager from '@/components/class/resources/ResourcesManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminResourcesPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <ResourcesManager />
      </AdminFrame>
    </ClassGuard>
  );
}