// frontend/src/app/class/student/messages/page.tsx

import { Suspense } from 'react';

import MessagesPage from '@/components/class/chat/MessagesPage';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassShell from '@/components/class/shared/ClassShell';
import { STUDENT_NAV } from '@/components/class/student/studentNav';

export default function StudentMessagesPage() {
  return (
    <ClassGuard roles={['student']}>
      <ClassShell nav={STUDENT_NAV}>
        {/* useSearchParams needs a Suspense boundary. */}
        <Suspense fallback={null}>
          <MessagesPage />
        </Suspense>
      </ClassShell>
    </ClassGuard>
  );
}