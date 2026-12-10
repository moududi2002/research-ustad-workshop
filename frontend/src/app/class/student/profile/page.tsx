// frontend/src/app/class/student/profile/page.tsx

import ProfilePage from '@/components/class/account/ProfilePage';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassShell from '@/components/class/shared/ClassShell';
import { STUDENT_NAV } from '@/components/class/student/studentNav';

export default function StudentProfilePage() {
  return (
    <ClassGuard roles={['student']}>
      <ClassShell nav={STUDENT_NAV}>
        <ProfilePage />
      </ClassShell>
    </ClassGuard>
  );
}