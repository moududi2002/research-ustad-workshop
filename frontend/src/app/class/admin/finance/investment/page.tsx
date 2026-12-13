// frontend/src/app/class/admin/finance/investment/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import FinanceEntriesManager from '@/components/class/finance/FinanceEntriesManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function FinanceInvestmentPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <FinanceEntriesManager kind="investment" />
      </AdminFrame>
    </ClassGuard>
  );
}
