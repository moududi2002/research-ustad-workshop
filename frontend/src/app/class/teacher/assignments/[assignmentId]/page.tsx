// frontend/src/app/class/teacher/assignments/[assignmentId]/page.tsx

import AssignmentReview from '@/components/class/assess/AssignmentReview';
import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherFrame from '@/components/class/teacher/TeacherFrame';

export default function TeacherAssignmentReviewPage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherFrame>
        <AssignmentReview backHref="/class/teacher/assignments" />
      </TeacherFrame>
    </ClassGuard>
  );
}
