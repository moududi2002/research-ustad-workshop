// frontend/src/app/class/admin/devices/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import DevicesPage from '@/components/class/account/DevicesPage';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminDevicesPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <DevicesPage />
      </AdminFrame>
    </ClassGuard>
  );
}