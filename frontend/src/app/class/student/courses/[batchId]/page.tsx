// frontend/src/app/class/student/courses/[batchId]/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import StudentCourseView from '@/components/class/student/StudentCourseView';

export default function StudentCoursePage() {
  return (
    <ClassGuard roles={['student']}>
      <StudentCourseView />
    </ClassGuard>
  );
}