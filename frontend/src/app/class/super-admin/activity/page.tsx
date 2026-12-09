// frontend/src/app/class/super-admin/activity/page.tsx

import { navFor } from '@/components/class/admin/adminNav';
import AuditLogTable from '@/components/class/admin/AuditLogTable';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassShell from '@/components/class/shared/ClassShell';

export default function SuperAdminActivityPage() {
  return (
    <ClassGuard roles={['super_admin']}>
      <ClassShell nav={navFor('super_admin')}>
        <AuditLogTable />
      </ClassShell>
    </ClassGuard>
  );
}