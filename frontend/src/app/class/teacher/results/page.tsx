// frontend/src/app/class/teacher/results/page.tsx

import GradebookManager from '@/components/class/assess/GradebookManager';
import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherFrame from '@/components/class/teacher/TeacherFrame';

export default function TeacherResultsPage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherFrame>
        <GradebookManager />
      </TeacherFrame>
    </ClassGuard>
  );
}