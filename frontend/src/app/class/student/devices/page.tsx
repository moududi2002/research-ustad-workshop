// frontend/src/app/class/student/devices/page.tsx

import DevicesPage from '@/components/class/account/DevicesPage';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassShell from '@/components/class/shared/ClassShell';
import { STUDENT_NAV } from '@/components/class/student/studentNav';

export default function StudentDevicesPage() {
  return (
    <ClassGuard roles={['student']}>
      <ClassShell nav={STUDENT_NAV}>
        <DevicesPage />
      </ClassShell>
    </ClassGuard>
  );
}