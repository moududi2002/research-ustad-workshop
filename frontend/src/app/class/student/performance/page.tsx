// frontend/src/app/class/student/performance/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassShell from '@/components/class/shared/ClassShell';
import StudentPerformance from '@/components/class/student/StudentPerformance';
import { STUDENT_NAV } from '@/components/class/student/studentNav';

export default function StudentPerformancePage() {
  return (
    <ClassGuard roles={['student']}>
      <ClassShell nav={STUDENT_NAV}>
        <StudentPerformance />
      </ClassShell>
    </ClassGuard>
  );
}