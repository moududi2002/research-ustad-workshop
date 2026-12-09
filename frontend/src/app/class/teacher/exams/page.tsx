// frontend/src/app/class/teacher/exams/page.tsx

import ExamsManager from '@/components/class/assess/ExamsManager';
import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherFrame from '@/components/class/teacher/TeacherFrame';

export default function TeacherExamsPage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherFrame>
        <ExamsManager />
      </TeacherFrame>
    </ClassGuard>
  );
}