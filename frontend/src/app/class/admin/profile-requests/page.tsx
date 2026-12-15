// frontend/src/app/class/admin/profile-requests/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import ProfileRequests from '@/components/class/admin/ProfileRequests';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminProfileRequestsPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <ProfileRequests />
      </AdminFrame>
    </ClassGuard>
  );
}