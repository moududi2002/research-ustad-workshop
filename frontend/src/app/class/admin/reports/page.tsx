// frontend/src/app/class/admin/reports/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import ReportsManager from '@/components/class/reports/ReportsManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminReportsPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <ReportsManager />
      </AdminFrame>
    </ClassGuard>
  );
}