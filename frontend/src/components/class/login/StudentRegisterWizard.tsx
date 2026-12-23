// frontend/src/components/class/login/StudentRegisterWizard.tsx
//
// Student account registration:
//   1 Student ID -> masked email
//   2 OTP sent to that email
//   3 OTP verified -> student information + password -> account created

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiCheck, FiCheckCircle, FiMail } from 'react-icons/fi';

import {
  apiError,
  studentLookup,
  studentRegister,
  studentSendOtp,
  studentVerifyOtp,
  type StudentProfile,
} from '@/lib/class/classApi';
import { currentNext, withNext } from '@/lib/class/loginNext';

const STEPS = ['Student ID', 'Verify email', 'Create account'];

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 outline-hidden transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10';

const primaryButton =
  'w-full rounded-xl bg-[#3A5A78] px-6 py-4 font-bold text-white transition hover:bg-[#263D55] disabled:cursor-not-allowed disabled:opacity-60';

type Step = 'id' | 'otp' | 'review' | 'done';

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-dashed border-slate-200 py-3 last:border-0 sm:flex-row sm:justify-between">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="break-all text-sm font-bold text-slate-800 sm:text-right">
        {value || '—'}
      </dd>
    </div>
  );
}

export default function StudentRegisterWizard() {
  const router = useRouter();

  const [step, setStep] = useState<Step>('id');
  const [studentId, setStudentId] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const [token, setToken] = useState('');
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Links in the confirmation page and email carry the ID: ?id=RU-WS02-0001
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id')?.trim().toUpperCase();

    if (id && /^[A-Z0-9-]{4,40}$/.test(id)) setStudentId(id);
  }, []);

  // Resend countdown.
  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  // Redirect to login a few seconds after success.
  useEffect(() => {
    if (step !== 'done') return;

    const timer = window.setTimeout(() => router.replace(withNext('/login', currentNext())), 3500);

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

  const onLookup = (event: FormEvent) => {
    event.preventDefault();

    void run(async () => {
      const result = await studentLookup(studentId.trim());

      setStudentId(result.studentId);
      setMaskedEmail(result.maskedEmail);
      setCodeSent(false);
    });
  };

  const sendCode = () =>
    run(async () => {
      const result = await studentSendOtp(studentId);

      setMaskedEmail(result.maskedEmail);
      setCodeSent(true);
      setCode('');
      setCooldown(60);
      setStep('otp');
    });

  const onVerify = (event: FormEvent) => {
    event.preventDefault();

    void run(async () => {
      const result = await studentVerifyOtp(studentId, code);

      setToken(result.verificationToken);
      setProfile(result.profile);
      setStep('review');
    });
  };

  const onRegister = (event: FormEvent) => {
    event.preventDefault();

    void run(async () => {
      await studentRegister(token, password, confirmPassword);
      setStep('done');
    });
  };

  const stepIndex = step === 'id' ? 0 : step === 'otp' ? 1 : 2;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-9">
      {/* Progress */}
      {step !== 'done' && (
        <ol className="mb-8 flex items-center" aria-label="Registration progress">
          {STEPS.map((label, index) => {
            const done = index < stepIndex;
            const active = index === stepIndex;

            return (
              <li key={label} className="flex flex-1 items-center last:flex-none">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${
                      done
                        ? 'border-[#3A5A78] bg-[#3A5A78] text-white'
                        : active
                          ? 'border-[#263D55] bg-[#263D55] text-white'
                          : 'border-slate-200 text-slate-400'
                    }`}
                  >
                    {done ? <FiCheck aria-hidden="true" /> : index + 1}
                  </span>
                  <span
                    className={`hidden text-xs font-semibold sm:inline ${
                      active || done ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {index < STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`mx-3 h-0.5 flex-1 rounded ${
                      done ? 'bg-[#3A5A78]' : 'bg-slate-200'
                    }`}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}

      {/* 1: Student ID */}
      {step === 'id' && (
        <>
          <h2 className="font-display text-2xl font-extrabold text-[#263D55]">
            Find your Student ID
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Enter your Student ID (for example RU-2412-0001). The ID from your
            registration email (RU-WS02-… or RU-RFC01-…) works too.
          </p>

          <form onSubmit={onLookup} className="mt-6 space-y-5">
            <input
              required
              value={studentId}
              onChange={(e) => {
                setStudentId(e.target.value.toUpperCase());
                setMaskedEmail('');
              }}
              placeholder="RU-2412-0001"
              maxLength={40}
              className={`${inputClass} font-semibold tracking-wide`}
            />

            {!maskedEmail && (
              <button type="submit" disabled={loading} className={primaryButton}>
                {loading ? 'Searching...' : 'Search'}
              </button>
            )}
          </form>

          {maskedEmail && (
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-4 rounded-xl bg-[#F5F8FB] p-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#263D55] text-white">
                  <FiMail aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#3A5A78]">
                    Student found · {studentId}
                  </p>
                  <p className="mt-1 break-all font-bold text-slate-900">
                    {maskedEmail}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    We will send a verification code to this email address.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => void sendCode()}
                className={primaryButton}
              >
                {loading ? 'Sending code...' : 'Send Verification Code'}
              </button>
            </div>
          )}
        </>
      )}

      {/* 2: OTP */}
      {step === 'otp' && (
        <>
          <h2 className="font-display text-2xl font-extrabold text-[#263D55]">
            Verify your email
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {codeSent ? 'We sent a 6-digit code to ' : 'Enter the code sent to '}
            <strong className="text-slate-800">{maskedEmail}</strong>. It
            expires in 10 minutes.
          </p>

          <form onSubmit={onVerify} className="mt-6 space-y-5">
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

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className={primaryButton}
            >
              {loading ? 'Verifying...' : 'Verify Code'}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setStep('id');
                setError('');
              }}
              className="font-medium text-slate-500 hover:text-[#3A5A78]"
            >
              Change Student ID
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

      {/* 3: Review + password */}
      {step === 'review' && profile && (
        <>
          <h2 className="font-display text-2xl font-extrabold text-[#263D55]">
            Confirm your information
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Your email is verified. Please check your details and choose a
            password.
          </p>

          <dl className="mt-5 rounded-xl border border-slate-200 bg-[#F5F8FB] px-5 py-2">
            <Row label="Student ID" value={profile.studentId} />
            <Row label="Name" value={profile.fullName} />
            <Row label="Email" value={profile.email} />
            <Row label="Phone / WhatsApp" value={profile.phone} />
            <Row label="University" value={profile.university} />
            <Row label="Department" value={profile.department} />
            {profile.programs && profile.programs.length > 0 ? (
              profile.programs.map((program) => (
                <Row key={program.key} label="Registered for" value={`${program.title} · ${program.shortTitle}`} />
              ))
            ) : (
              <Row label="Course" value={`${profile.course} · ${profile.batch}`} />
            )}
          </dl>

          <form onSubmit={onRegister} className="mt-6 space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </span>
              <input
                required
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters, with a letter and a number"
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Confirm password
              </span>
              <input
                required
                type="password"
                autoComplete="new-password"
                maxLength={128}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className={inputClass}
              />
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-[#F5F8FB] p-4">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[#3A5A78]"
              />
              <span className="text-sm leading-6 text-slate-700">
                I confirm that the information above is correct.
              </span>
            </label>

            <button
              type="submit"
              disabled={loading || !confirmed}
              className={primaryButton}
            >
              {loading ? 'Creating account...' : 'Create My Account'}
            </button>
          </form>
        </>
      )}

      {/* done */}
      {step === 'done' && (
        <div className="py-4 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <FiCheckCircle aria-hidden="true" className="h-8 w-8" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-extrabold text-[#263D55]">
            Account created
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            You can now log in with your email or Student ID. Redirecting to
            the login page...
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
          Already have an account?{' '}
          <Link href="/login" className="font-bold text-[#3A5A78] hover:underline">
            Log in
          </Link>
        </div>
      )}
    </div>
  );
}