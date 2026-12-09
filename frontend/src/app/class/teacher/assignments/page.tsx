// frontend/src/app/class/teacher/assignments/page.tsx

import AssignmentsManager from '@/components/class/assess/AssignmentsManager';
import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherFrame from '@/components/class/teacher/TeacherFrame';

export default function TeacherAssignmentsPage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherFrame>
        <AssignmentsManager />
      </TeacherFrame>
    </ClassGuard>
  );
}