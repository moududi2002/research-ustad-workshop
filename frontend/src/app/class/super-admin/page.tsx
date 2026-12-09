// frontend/src/app/class/super-admin/page.tsx

import AdminHome from '@/components/class/admin/AdminHome';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function SuperAdminDashboardPage() {
  return (
    <ClassGuard roles={['super_admin']}>
      <AdminHome />
    </ClassGuard>
  );
}