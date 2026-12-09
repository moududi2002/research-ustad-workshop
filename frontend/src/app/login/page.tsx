// frontend/src/app/login/page.tsx

import type { Metadata } from 'next';
import AuthLayout from '@/components/class/login/AuthLayout';
import LoginForm from '@/components/class/login/LoginForm';

export const metadata: Metadata = { title: 'Login' };

export default function LoginPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue your classes, resources, exams and results."
    >
      <LoginForm />
    </AuthLayout>
  );
}