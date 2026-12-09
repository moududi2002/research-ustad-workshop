// frontend/src/app/class/super-admin/users/page.tsx

import { navFor } from '@/components/class/admin/adminNav';
import UsersManager from '@/components/class/admin/UsersManager';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassShell from '@/components/class/shared/ClassShell';

export default function SuperAdminUsersPage() {
  return (
    <ClassGuard roles={['super_admin']}>
      <ClassShell nav={navFor('super_admin')}>
        <UsersManager />
      </ClassShell>
    </ClassGuard>
  );
}