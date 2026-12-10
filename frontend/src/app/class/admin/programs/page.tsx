// frontend/src/app/class/admin/programs/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import ProgramsManager from '@/components/class/programs/ProgramsManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function ProgramsPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <ProgramsManager />
      </AdminFrame>
    </ClassGuard>
  );
}