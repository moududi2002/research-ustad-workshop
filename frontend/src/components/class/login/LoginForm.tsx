// frontend/src/components/class/login/LoginForm.tsx

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiEye, FiEyeOff, FiLock, FiUser } from 'react-icons/fi';

import { apiError, classLogin, classMe } from '@/lib/class/classApi';
import { currentNext, withNext } from '@/lib/class/loginNext';
import { dashboardPath } from '../shared/classRoles';

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-hidden transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10';

export type LoginPortal = 'student' | 'teacher' | 'admin' | undefined;

export default function LoginForm({ portal }: { portal?: LoginPortal }) {
  const isStudent = !portal || portal === 'student';
  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Already logged in? Go straight to the asked page / the dashboard.
  useEffect(() => {
    classMe()
      .then((user) =>
        router.replace(
          user.mustChangePassword
            ? withNext('/class/change-password', currentNext())
            : currentNext() ?? dashboardPath(user.role),
        ),
      )
      .catch(() => undefined);
  }, [router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError('');

    try {
      const user = await classLogin(identifier.trim(), password);

      // Temporary password (new account or admin reset): choose a new one first.
      // Back to the page that was asked for (if any), else the dashboard.
      router.replace(
        user.mustChangePassword
          ? withNext('/class/change-password', currentNext())
          : currentNext() ?? dashboardPath(user.role),
      );
    } catch (err) {
      setError(apiError(err, 'Unable to log in. Please try again.'));
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-9">
      <h2 className="font-display text-2xl font-extrabold text-[#263D55]">
        Log in to your account
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        {isStudent ? 'Use your email or Student ID.' : 'Use the email address of your account.'}
      </p>

      <form onSubmit={onSubmit} className="mt-7 space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            {isStudent ? 'Email or Student ID' : 'Email address'}
          </span>
          <div className="relative">
            <FiUser
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={isStudent ? 'you@example.com or RU-2412-0001' : 'you@example.com'}
              maxLength={254}
              className={inputClass}
            />
          </div>
        </label>

        <label className="block">
          <span className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
            Password
            <Link
              href="/login/forgot-password"
              className="font-semibold text-[#3A5A78] hover:underline"
            >
              Forgot password?
            </Link>
          </span>
          <div className="relative">
            <FiLock
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              required
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              maxLength={128}
              className={`${inputClass} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:text-slate-700"
            >
              {showPassword ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#3A5A78] px-6 py-4 font-bold text-white transition hover:bg-[#263D55] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Logging in...' : 'Log In'}
        </button>
      </form>

      {isStudent ? (
        <div className="mt-7 border-t border-slate-100 pt-6 text-center text-sm text-slate-600">
          New student?{' '}
          <Link href={withNext('/login/register', currentNext())} className="font-bold text-[#3A5A78] hover:underline">
            Create your account
          </Link>
        </div>
      ) : (
        <div className="mt-7 space-y-2 border-t border-slate-100 pt-6 text-center text-sm text-slate-600">
          <p>
            Accounts are created by the Super Admin. If you cannot log in, please contact them.
          </p>
          {portal === 'admin' && (
            <p>
              Looking for the Batch-01 registration admin?{' '}
              <Link href="/admin/login" className="font-bold text-[#3A5A78] hover:underline">
                Open it here
              </Link>
            </p>
          )}
          <p>
            Are you a student?{' '}
            <Link href="/login?as=student" className="font-bold text-[#3A5A78] hover:underline">
              Student Portal
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}