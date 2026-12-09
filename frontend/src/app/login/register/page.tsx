// frontend/src/app/login/register/page.tsx

import type { Metadata } from 'next';
import AuthLayout from '@/components/class/login/AuthLayout';
import StudentRegisterWizard from '@/components/class/login/StudentRegisterWizard';

export const metadata: Metadata = { title: 'Create Student Account' };

export default function StudentRegisterPage() {
  return (
    <AuthLayout
      title="Create your student account"
      subtitle="Use your Student ID and verify your email to get started."
    >
      <StudentRegisterWizard />
    </AuthLayout>
  );
}