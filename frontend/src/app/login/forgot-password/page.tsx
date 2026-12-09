// frontend/src/app/login/forgot-password/page.tsx

import type { Metadata } from 'next';
import AuthLayout from '@/components/class/login/AuthLayout';
import ForgotPasswordForm from '@/components/class/login/ForgotPasswordForm';

export const metadata: Metadata = { title: 'Forgot Password' };

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We will email a verification code to the address on your account."
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}