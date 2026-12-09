// frontend/src/app/class/student/routine/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import StudentRoutine from '@/components/class/student/StudentRoutine';

export default function StudentRoutinePage() {
  return (
    <ClassGuard roles={['student']}>
      <StudentRoutine />
    </ClassGuard>
  );
}