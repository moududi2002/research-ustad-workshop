// frontend/src/app/class/admin/routine/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import RoutineManager from '@/components/class/admin/routine/RoutineManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function RoutinePage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <RoutineManager />
      </AdminFrame>
    </ClassGuard>
  );
}