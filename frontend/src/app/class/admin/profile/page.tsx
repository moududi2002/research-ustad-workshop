// frontend/src/app/class/admin/profile/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import ProfilePage from '@/components/class/account/ProfilePage';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminProfilePage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <ProfilePage />
      </AdminFrame>
    </ClassGuard>
  );
}