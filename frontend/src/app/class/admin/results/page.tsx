// frontend/src/app/class/admin/results/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import GradebookManager from '@/components/class/assess/GradebookManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminResultsPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <GradebookManager />
      </AdminFrame>
    </ClassGuard>
  );
}