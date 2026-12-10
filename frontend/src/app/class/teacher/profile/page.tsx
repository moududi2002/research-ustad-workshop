// frontend/src/app/class/teacher/profile/page.tsx

import ProfilePage from '@/components/class/account/ProfilePage';
import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherFrame from '@/components/class/teacher/TeacherFrame';

export default function TeacherProfilePage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherFrame>
        <ProfilePage />
      </TeacherFrame>
    </ClassGuard>
  );
}