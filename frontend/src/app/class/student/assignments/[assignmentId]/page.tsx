// frontend/src/app/class/student/assignments/[assignmentId]/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import StudentAssignmentPage from '@/components/class/student/StudentAssignmentPage';

export default function StudentAssignmentRoute() {
  return (
    <ClassGuard roles={['student']}>
      <StudentAssignmentPage />
    </ClassGuard>
  );
}
