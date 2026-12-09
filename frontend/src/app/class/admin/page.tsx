// frontend/src/app/class/admin/page.tsx

import AdminHome from '@/components/class/admin/AdminHome';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminDashboardPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminHome />
    </ClassGuard>
  );
}