// frontend/src/app/class/admin/live-classes/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import LiveClasses from '@/components/class/admin/LiveClasses';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function LiveClassesPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <LiveClasses />
      </AdminFrame>
    </ClassGuard>
  );
}
