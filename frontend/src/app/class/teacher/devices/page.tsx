// frontend/src/app/class/teacher/devices/page.tsx

import DevicesPage from '@/components/class/account/DevicesPage';
import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherFrame from '@/components/class/teacher/TeacherFrame';

export default function TeacherDevicesPage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherFrame>
        <DevicesPage />
      </TeacherFrame>
    </ClassGuard>
  );
}