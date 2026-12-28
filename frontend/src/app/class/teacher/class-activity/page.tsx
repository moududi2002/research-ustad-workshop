// frontend/src/app/class/teacher/class-activity/page.tsx

import ClassActivityManager from '@/components/class/activity/ClassActivityManager';
import ClassroomFrame from '@/components/class/classroom/ClassroomFrame';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function TeacherClassActivityPage() {
  return (
    <ClassGuard roles={['teacher']}>
      <ClassroomFrame>
        <ClassActivityManager />
      </ClassroomFrame>
    </ClassGuard>
  );
}
