// frontend/src/app/class/admin/class-activity/page.tsx

import ClassActivityManager from '@/components/class/activity/ClassActivityManager';
import ClassroomFrame from '@/components/class/classroom/ClassroomFrame';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminClassActivityPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <ClassroomFrame>
        <ClassActivityManager />
      </ClassroomFrame>
    </ClassGuard>
  );
}
