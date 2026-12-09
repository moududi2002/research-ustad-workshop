// frontend/src/app/class/teacher/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherHome from '@/components/class/teacher/TeacherHome';

export default function TeacherDashboardPage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherHome />
    </ClassGuard>
  );
}