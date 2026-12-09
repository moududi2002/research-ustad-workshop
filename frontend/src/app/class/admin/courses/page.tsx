// frontend/src/app/class/admin/courses/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import CoursesManager from '@/components/class/admin/academic/CoursesManager';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function CoursesPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <CoursesManager />
      </AdminFrame>
    </ClassGuard>
  );
}