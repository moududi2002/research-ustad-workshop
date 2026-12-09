// frontend/src/app/class/student/courses/[batchId]/attendance/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import StudentAttendancePage from '@/components/class/student/StudentAttendancePage';

export default function StudentAttendanceRoute() {
  return (
    <ClassGuard roles={['student']}>
      <StudentAttendancePage />
    </ClassGuard>
  );
}