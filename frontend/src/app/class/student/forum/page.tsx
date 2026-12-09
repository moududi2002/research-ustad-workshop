// frontend/src/app/class/student/forum/page.tsx

import { Suspense } from 'react';

import ForumPage from '@/components/class/forum/ForumPage';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassShell from '@/components/class/shared/ClassShell';
import { STUDENT_NAV } from '@/components/class/student/studentNav';

export default function StudentForumPage() {
  return (
    <ClassGuard roles={['student']}>
      <ClassShell nav={STUDENT_NAV}>
        {/* useSearchParams needs a Suspense boundary. */}
        <Suspense fallback={null}>
          <ForumPage />
        </Suspense>
      </ClassShell>
    </ClassGuard>
  );
}