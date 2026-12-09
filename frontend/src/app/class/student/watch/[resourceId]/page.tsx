// frontend/src/app/class/student/watch/[resourceId]/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import StudentWatch from '@/components/class/student/StudentWatch';

export default function StudentWatchPage() {
  return (
    <ClassGuard roles={['student']}>
      <StudentWatch />
    </ClassGuard>
  );
}