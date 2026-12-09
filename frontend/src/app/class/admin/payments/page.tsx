// frontend/src/app/class/admin/payments/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import PaymentsManager from '@/components/class/payments/PaymentsManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminPaymentsPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <PaymentsManager />
      </AdminFrame>
    </ClassGuard>
  );
}