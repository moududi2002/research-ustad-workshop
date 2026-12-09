// frontend/src/app/class/admin/forum/page.tsx

import { Suspense } from 'react';

import AdminFrame from '@/components/class/admin/AdminFrame';
import ForumPage from '@/components/class/forum/ForumPage';
import ClassGuard from '@/components/class/shared/ClassGuard';

export default function AdminForumPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <Suspense fallback={null}>
          <ForumPage />
        </Suspense>
      </AdminFrame>
    </ClassGuard>
  );
}