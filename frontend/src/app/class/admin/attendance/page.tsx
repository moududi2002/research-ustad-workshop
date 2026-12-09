// frontend/src/app/class/admin/attendance/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import AttendanceManager from '@/components/class/engage/AttendanceManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminAttendancePage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <AttendanceManager />
      </AdminFrame>
    </ClassGuard>
  );
}