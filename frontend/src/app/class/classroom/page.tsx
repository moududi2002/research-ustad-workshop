// frontend/src/app/class/classroom/page.tsx

import ClassroomFrame from '@/components/class/classroom/ClassroomFrame';
import ClassroomHome from '@/components/class/classroom/ClassroomHome';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function ClassroomPage() {
  return (
    <ClassGuard roles={['super_admin', 'admin', 'teacher', 'student']}>
      <ClassroomFrame>
        <ClassroomHome />
      </ClassroomFrame>
    </ClassGuard>
  );
}
