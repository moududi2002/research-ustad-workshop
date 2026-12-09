// frontend/src/app/class/student/notices/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import StudentNotices from '@/components/class/student/StudentNotices';

export default function StudentNoticesPage() {
  return (
    <ClassGuard roles={['student']}>
      <StudentNotices />
    </ClassGuard>
  );
}