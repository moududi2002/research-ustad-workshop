// frontend/src/app/class/super-admin/backup/page.tsx

import { navFor } from '@/components/class/admin/adminNav';
import BackupManager from '@/components/class/backup/BackupManager';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassShell from '@/components/class/shared/ClassShell';

export default function SuperAdminBackupPage() {
  return (
    <ClassGuard roles={['super_admin']}>
      <ClassShell nav={navFor('super_admin')}>
        <BackupManager />
      </ClassShell>
    </ClassGuard>
  );
}