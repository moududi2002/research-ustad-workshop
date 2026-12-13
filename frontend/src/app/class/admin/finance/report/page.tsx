// frontend/src/app/class/admin/finance/report/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import FinanceReportView from '@/components/class/finance/FinanceReportView';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function FinanceReportPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <FinanceReportView />
      </AdminFrame>
    </ClassGuard>
  );
}
