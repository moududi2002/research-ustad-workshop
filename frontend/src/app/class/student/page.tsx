// frontend/src/app/class/student/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import StudentHome from '@/components/class/student/StudentHome';

export default function StudentDashboardPage() {
  return (
    <ClassGuard roles={['student']}>
      <StudentHome />
    </ClassGuard>
  );
}