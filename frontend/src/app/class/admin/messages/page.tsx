// frontend/src/app/class/admin/messages/page.tsx

import { Suspense } from 'react';

import AdminFrame from '@/components/class/admin/AdminFrame';
import MessagesPage from '@/components/class/chat/MessagesPage';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminMessagesPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <Suspense fallback={null}>
          <MessagesPage />
        </Suspense>
      </AdminFrame>
    </ClassGuard>
  );
}