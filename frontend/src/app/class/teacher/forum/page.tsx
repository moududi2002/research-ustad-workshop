// frontend/src/app/class/teacher/forum/page.tsx

import { Suspense } from 'react';

import ForumPage from '@/components/class/forum/ForumPage';
import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherFrame from '@/components/class/teacher/TeacherFrame';

export default function TeacherForumPage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherFrame>
        <Suspense fallback={null}>
          <ForumPage />
        </Suspense>
      </TeacherFrame>
    </ClassGuard>
  );
}