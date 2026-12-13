// frontend/src/app/class/admin/finance/earning/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import FinanceEntriesManager from '@/components/class/finance/FinanceEntriesManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function FinanceEarningPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <FinanceEntriesManager kind="earning" />
      </AdminFrame>
    </ClassGuard>
  );
}
