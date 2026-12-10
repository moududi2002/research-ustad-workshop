// frontend/src/app/class/teacher/messages/page.tsx

import { Suspense } from 'react';

import MessagesPage from '@/components/class/chat/MessagesPage';
import ClassGuard from '@/components/class/shared/ClassGuard';
import TeacherFrame from '@/components/class/teacher/TeacherFrame';

export default function TeacherMessagesPage() {
  return (
    <ClassGuard roles={['teacher']}>
      <TeacherFrame>
        <Suspense fallback={null}>
          <MessagesPage />
        </Suspense>
      </TeacherFrame>
    </ClassGuard>
  );
}