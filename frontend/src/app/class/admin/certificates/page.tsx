// frontend/src/app/class/admin/certificates/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import CertificatesManager from '@/components/class/certificates/CertificatesManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminCertificatesPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <CertificatesManager />
      </AdminFrame>
    </ClassGuard>
  );
}