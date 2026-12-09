// frontend/src/app/class/change-password/page.tsx

import ChangePasswordForm from '@/components/class/shared/ChangePasswordForm';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassShell from '@/components/class/shared/ClassShell';

export default function ChangePasswordPage() {
  return (
    <ClassGuard
      roles={['super_admin', 'admin', 'teacher', 'student']}
      allowPasswordChange
    >
      <ClassShell>
        <ChangePasswordForm />
      </ClassShell>
    </ClassGuard>
  );
}