// frontend/src/app/class/admin/classroom/page.tsx
//
// Classroom Management: live ice-breakers and activities of the
// Research Foundation Course classes (Admin / Super Admin).

import '@/app/fc-batch01/fc-batch01.css';
import AdminFrame from '@/components/class/admin/AdminFrame';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassroomAdmin from '@/components/fc-batch01/admin/ClassroomAdmin';
import { CLASSES } from '@/components/fc-batch01/admin/classTabs';
import ClassroomScope from '@/components/fc-batch01/theme/ClassroomTheme';
import { classroomFontClass } from '@/components/fc-batch01/theme/fonts';

export default function ClassroomManagementPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <ClassroomScope fontClass={classroomFontClass} className="rounded-2xl">
          <ClassroomAdmin classes={CLASSES} />
        </ClassroomScope>
      </AdminFrame>
    </ClassGuard>
  );
}
