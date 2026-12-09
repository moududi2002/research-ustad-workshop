// frontend/src/app/class/admin/exams/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import ExamsManager from '@/components/class/assess/ExamsManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminExamsPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <ExamsManager />
      </AdminFrame>
    </ClassGuard>
  );
}