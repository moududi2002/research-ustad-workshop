// frontend/src/app/class/student/exams/[examId]/page.tsx

import { Suspense } from 'react';

import ClassGuard from '@/components/class/shared/ClassGuard';
import StudentExamRunner from '@/components/class/student/StudentExamRunner';

export default function StudentExamRoute() {
  return (
    <ClassGuard roles={['student']}>
      <Suspense fallback={null}>
        <StudentExamRunner />
      </Suspense>
    </ClassGuard>
  );
}