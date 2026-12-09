// frontend/src/app/class/student/courses/[batchId]/work/page.tsx

import { Suspense } from 'react';

import ClassGuard from '@/components/class/shared/ClassGuard';
import StudentWorkPage from '@/components/class/student/StudentWorkPage';

export default function StudentWorkRoute() {
  return (
    <ClassGuard roles={['student']}>
      <Suspense fallback={null}>
        <StudentWorkPage />
      </Suspense>
    </ClassGuard>
  );
}