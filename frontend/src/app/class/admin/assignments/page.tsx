// frontend/src/app/class/admin/assignments/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import AssignmentsManager from '@/components/class/assess/AssignmentsManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminAssignmentsPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <AssignmentsManager />
      </AdminFrame>
    </ClassGuard>
  );
}