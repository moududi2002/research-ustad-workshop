// frontend/src/app/class/teacher/attendance/page.tsx

import AttendanceManager from '@/components/class/engage/AttendanceManager';
import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherFrame from '@/components/class/teacher/TeacherFrame';

export default function TeacherAttendancePage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherFrame>
        <AttendanceManager />
      </TeacherFrame>
    </ClassGuard>
  );
}