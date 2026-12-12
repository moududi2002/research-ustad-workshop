// frontend/src/components/class/login/ForgotPasswordForm.tsx
//
// Forgot password (all roles): 1) email / Student ID -> code by email,
// 2) code + new password.

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiCheckCircle } from 'react-icons/fi';

import {
  apiError,
  forgotPasswordRequest,
  forgotPasswordReset,
} from '@/lib/class/classApi';

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 outline-hidden transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10';

const primaryButton =
  'w-full rounded-xl bg-[#3A5A78] px-6 py-4 font-bold text-white transition hover:bg-[#263D55] disabled:cursor-not-allowed disabled:opacity-60';

type Step = 'request' | 'reset' | 'done';

export default function ForgotPasswordForm() {
  const router = useRouter();

  const [step, setStep] = useState<Step>('request');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step !== 'done') return;

    const timer = window.setTimeout(() => router.replace('/login'), 3500);

    return () => window.clearTimeout(timer);
  }, [step, router]);

  async function run(action: () => Promise<void>) {
    if (loading) return;

    setLoading(true);
    setError('');

    try {
      await action();
    } catch (err) {
      setError(apiError(err, 'Something went wrong. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  const sendCode = () =>
    run(async () => {
      const result = await forgotPasswordRequest(identifier.trim());

      setNotice(result.message);
      setCode('');
      setCooldown(60);
      setStep('reset');
    });

  const onRequest = (event: FormEvent) => {
    event.preventDefault();
    void sendCode();
  };

  const onReset = (event: FormEvent) => {
    event.preventDefault();

    void run(async () => {
      await forgotPasswordReset(
        identifier.trim(),
        code,
        password,
        confirmPassword,
      );

      setStep('done');
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-9">
      {step === 'request' && (
        <>
          <h2 className="font-display text-2xl font-extrabold text-[#263D55]">
            Forgot your password?
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Enter your email or Student ID. We will email you a 6-digit code.
          </p>

          <form onSubmit={onRequest} className="mt-6 space-y-5">
            <input
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com or RU-RFC01-0001"
              maxLength={254}
              className={inputClass}
            />

            <button type="submit" disabled={loading} className={primaryButton}>
              {loading ? 'Sending code...' : 'Send Code'}
            </button>
          </form>
        </>
      )}

      {step === 'reset' && (
        <>
          <h2 className="font-display text-2xl font-extrabold text-[#263D55]">
            Choose a new password
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">{notice}</p>

          <form onSubmit={onReset} className="mt-6 space-y-5">
            <input
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-center text-2xl font-bold tracking-[0.5em] text-slate-900 outline-hidden transition focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10"
            />

            <input
              required
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (8+ characters, letter and number)"
              className={inputClass}
            />

            <input
              required
              type="password"
              autoComplete="new-password"
              maxLength={128}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className={inputClass}
            />

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className={primaryButton}
            >
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setStep('request');
                setError('');
              }}
              className="font-medium text-slate-500 hover:text-[#3A5A78]"
            >
              Change email / ID
            </button>

            <button
              type="button"
              disabled={loading || cooldown > 0}
              onClick={() => void sendCode()}
              className="font-semibold text-[#3A5A78] hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </button>
          </div>
        </>
      )}

      {step === 'done' && (
        <div className="py-4 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <FiCheckCircle aria-hidden="true" className="h-8 w-8" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-extrabold text-[#263D55]">
            Password updated
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            You can now log in with your new password. Redirecting...
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-xl bg-[#3A5A78] px-8 py-3.5 font-bold text-white transition hover:bg-[#263D55]"
          >
            Go to Login
          </Link>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {step !== 'done' && (
        <div className="mt-7 border-t border-slate-100 pt-6 text-center text-sm text-slate-600">
          Remembered it?{' '}
          <Link href="/login" className="font-bold text-[#3A5A78] hover:underline">
            Back to login
          </Link>
        </div>
      )}
    </div>
  );
}