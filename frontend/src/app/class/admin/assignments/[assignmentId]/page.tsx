// frontend/src/app/class/admin/assignments/[assignmentId]/page.tsx

import AdminFrame from '@/components/class/admin/AdminFrame';
import AssignmentReview from '@/components/class/assess/AssignmentReview';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminAssignmentReviewPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <AssignmentReview backHref="/class/admin/assignments" />
      </AdminFrame>
    </ClassGuard>
  );
}
