// frontend/src/app/class/teacher/resources/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherResourcesPage from '@/components/class/teacher/TeacherResourcesPage';

export default function TeacherResourcesRoute() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherResourcesPage />
    </ClassGuard>
  );
}