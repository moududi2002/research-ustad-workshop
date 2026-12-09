// frontend/src/app/class/teacher/notices/page.tsx

import NoticesManager from '@/components/class/engage/NoticesManager';
import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherFrame from '@/components/class/teacher/TeacherFrame';

export default function TeacherNoticesPage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherFrame>
        <NoticesManager />
      </TeacherFrame>
    </ClassGuard>
  );
}