// frontend/src/app/login/page.tsx
//
// One login for everybody. /login?as=student|teacher|admin only changes the
// wording; the account decides which dashboard opens after login.

import type { Metadata } from 'next';
import AuthLayout from '@/components/class/login/AuthLayout';
import LoginForm, { type LoginPortal } from '@/components/class/login/LoginForm';

export const metadata: Metadata = { title: 'Login' };

const TEXT: Record<'student' | 'teacher' | 'admin', { eyebrow: string; title: string; subtitle: string }> = {
  student: {
    eyebrow: 'Student Portal',
    title: 'Welcome back',
    subtitle: 'Log in to continue your classes, resources, exams and results.',
  },
  teacher: {
    eyebrow: 'Teacher Login',
    title: 'Welcome, teacher',
    subtitle: 'Log in to manage your classes, resources, exams and grading.',
  },
  admin: {
    eyebrow: 'Admin Dashboard',
    title: 'Admin login',
    subtitle: 'Log in to manage courses, students, payments and reports.',
  },
};

export default async function LoginPage({ searchParams }: { searchParams?: Promise<{ as?: string | string[] }> }) {
  const query = (await searchParams) ?? {};
  const raw = Array.isArray(query.as) ? query.as[0] : query.as;
  const portal: LoginPortal = raw === 'teacher' || raw === 'admin' || raw === 'student' ? raw : undefined;
  const text = TEXT[portal ?? 'student'];

  return (
    <AuthLayout eyebrow={text.eyebrow} title={text.title} subtitle={text.subtitle}>
      <LoginForm portal={portal} />
    </AuthLayout>
  );
}