// frontend/src/app/undergraduate-study-usa/register/page.tsx

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiChevronDown, FiMail } from 'react-icons/fi';

import Footer from '@/components/Footer';
import PayFooter from '@/components/PayFooter';

import {
  FlowHeader,
  FlowHero,
} from '@/components/batch-flow/BatchFlow';
import {
  RegistrationStatusBanner,
  useBatchSettings,
} from '@/components/batch-flow/RegistrationWindow';
import BoardingPassSummary from '@/components/usa-workshop/BoardingPassSummary';
import RegistrationJourney from '@/components/usa-workshop/registration/RegistrationJourney';
import {
  EMPTY_FORM,
  type FormKey,
  type RegistrationForm,
} from '@/components/usa-workshop/registration/formRules';
import { USA_API } from '@/data/usaUndergradRegistration';
import { USA_WORKSHOP_PATH } from '@/data/usaUndergradWorkshop';

const BASE = USA_WORKSHOP_PATH;

// Answers survive a refresh, in this browser tab only.
const DRAFT_KEY = 'usa-workshop-registration-draft';

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-hidden transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10';


export default function UsaWorkshopRegistrationPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const { settings, failed: settingsFailed } = useBatchSettings(USA_API);
  const [resumeEmail, setResumeEmail] = useState('');
  const [resumeOtp, setResumeOtp] = useState('');
  const [resumeInput, setResumeInput] = useState('');
  const [resumeLoading, setResumeLoading] = useState(false);

  const [resumeNotice, setResumeNotice] = useState<{
    type: 'confirmed' | 'not-registered';
    text: string;
  } | null>(null);

  const [form, setForm] = useState<RegistrationForm>(EMPTY_FORM);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);

  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
      if (draft) setForm({ ...EMPTY_FORM, ...draft, consent: false });
    } catch {
      // No storage or an unreadable draft: start with an empty form.
    }
    setDraftLoaded(true);
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {
      // Storage is optional.
    }
  }, [form, draftLoaded]);

  useEffect(() => {
    if (settingsFailed) toast.error('Unable to load workshop information');
  }, [settingsFailed]);

  function update(
    key: FormKey,
    value: string | boolean,
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function showResumeSection() {
    setResumeOpen(true);
    window.setTimeout(() => {
      document
        .getElementById('resume-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  }


  async function requestResumeOtp(emailInput: string) {
    const email = emailInput.trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Enter a valid registered email address');
      return;
    }

    setResumeLoading(true);

    try {
      const response = await fetch(`${USA_API}/resume/request`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(', ')
            : result.message || 'Unable to send verification code',
        );
      }

            // Already confirmed: nothing to recover.
      if (result.outcome === 'confirmed') {
        setResumeInput(email);
        setResumeNotice({
          type: 'confirmed',
          text: 'Your registration for this email is already confirmed. Please check your email and SMS for your confirmation and invoice, or log in to the Student Portal.',
        });
        showResumeSection();
        return;
      }

      // No registration exists for this email.
      if (result.outcome === 'not_registered') {
        setResumeInput(email);
        setResumeNotice({
          type: 'not-registered',
          text: 'You are not registered yet. Please complete the form below to register for the workshop.',
        });
        showResumeSection();
        return;
      }

      // Pending registration: a verification code was sent.
      setResumeNotice(null);
      setResumeEmail(email);
      setResumeOtp('');

      toast.success('Check your email for a verification code');

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to send verification code',
      );
    } finally {
      setResumeLoading(false);
    }
  }

  async function verifyResumeOtp() {
    if (!/^\d{6}$/.test(resumeOtp)) {
      toast.error('Please enter the six-digit OTP');
      return;
    }

    setResumeLoading(true);

    try {
      const response = await fetch(`${USA_API}/resume/verify`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resumeEmail,
          code: resumeOtp,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(', ')
            : result.message || 'OTP verification failed',
        );
      }

      // The proxy has now set a new HttpOnly session cookie.
      toast.success('Registration session restored');
      router.replace(`${BASE}/checkout`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Verification failed',
      );
    } finally {
      setResumeLoading(false);
    }
  }

  async function submitRegistration() {
    setLoading(true);

    try {
      const response = await fetch(`${USA_API}/register`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      });

      const result = await response.json().catch(() => ({}));

      // Existing email: do not create another registration.
      // Verify ownership by sending an OTP.
      if (
          response.status === 409 &&
          result.code === 'EMAIL_ALREADY_REGISTERED'
        ) {
          await requestResumeOtp(form.email);
          return;
        }
      if (!response.ok) {
        const message = Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message;

        throw new Error(
          message || 'Registration could not be completed',
        );
      }

      sessionStorage.removeItem(DRAFT_KEY);
      toast.success('Registration information saved');
      router.push(`${BASE}/checkout`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Registration failed',
      );
    } finally {
      setLoading(false);
    }
  }

  

    const isOpen = settings?.registration?.isOpen ?? false;

  // Existing-registration verification screen.
  if (resumeEmail) {
    return (
      <main className="min-h-screen bg-[#F5F8FB] text-slate-900">
        <FlowHeader
          label="WORKSHOP REGISTRATION"
          backHref={BASE}
          backLabel="Workshop Details"
        />

        <section className="bg-[#263D55] pb-36 pt-12 text-center text-white sm:pt-16">
          <div className="container-custom">
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
              <span className="h-px w-8 bg-[#F0C9BE]" aria-hidden="true" />
              Undergraduate Study in the USA
              <span className="h-px w-8 bg-[#F0C9BE]" aria-hidden="true" />
            </p>
            <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">
              Resume Your Registration
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-200">
              This email already has a registration. Verify your identity to
              securely continue where you left off.
            </p>
          </div>
        </section>

        <div className="container-custom relative z-10 -mt-24 pb-16">
          <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-9">
            <div className="flex items-center gap-4 rounded-xl bg-[#F5F8FB] p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#263D55] text-white">
                <FiMail aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3A5A78]">
                  Verification email
                </p>
                <p className="break-all font-bold text-slate-900">{resumeEmail}</p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-slate-500">
              Enter the six-digit code sent to your inbox. The code expires
              after 10 minutes.
            </p>

            <div className="mt-6">
              <label
                htmlFor="usaResumeOtp"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Six-digit verification code
              </label>

              <input
                id="usaResumeOtp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={resumeOtp}
                onChange={(event) =>
                  setResumeOtp(
                    event.target.value.replace(/\D/g, '').slice(0, 6),
                  )
                }
                placeholder="000000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-center text-2xl font-bold tracking-[0.5em] text-slate-900 outline-hidden transition focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10"
              />
            </div>

            <button
              type="button"
              onClick={() => void verifyResumeOtp()}
              disabled={resumeLoading || resumeOtp.length !== 6}
              className="mt-6 w-full rounded-xl bg-[#3A5A78] px-6 py-4 font-bold text-white transition hover:bg-[#263D55] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {resumeLoading ? 'Verifying...' : 'Verify & Continue to Checkout'}
            </button>

            <button
              type="button"
              disabled={resumeLoading}
              onClick={() => void requestResumeOtp(resumeEmail)}
              className="mt-4 w-full text-center text-sm font-semibold text-[#3A5A78] hover:underline disabled:opacity-50"
            >
              Resend verification code
            </button>

            <div className="mt-5 border-t border-slate-100 pt-5 text-center">
              <button
                type="button"
                onClick={() => {
                  setResumeEmail('');
                  setResumeOtp('');
                }}
                className="text-sm font-medium text-slate-500 hover:text-[#3A5A78]"
              >
                Back to registration form
              </button>
            </div>
          </div>
        </div>

        <Footer />
        <PayFooter />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FB] text-slate-900">
      <FlowHeader
        label="WORKSHOP REGISTRATION"
        backHref={BASE}
        backLabel="Workshop Details"
      />

      <FlowHero
        eyebrow="Workshop · Undergraduate Study in the USA"
        title="Reserve your seat"
        subtitle="It takes about two minutes. Your answers help us shape the session around the students who join."
        step={0}
      />

      <div className="container-custom relative z-10 -mt-14 pb-16">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          {/* ------------------------------------------------ form column */}
          <div className="space-y-6">
            {settings &&
              (settings.registration.isOpen || settings.registration.closedReason !== 'manually_disabled' ? (
                <RegistrationStatusBanner settings={settings} />
              ) : (
                <p role="status" className="rounded-2xl border border-[#3A5A78]/20 bg-[#F0F5F8] p-5 text-sm font-bold text-[#263D55]">
                  Registration is not open right now. Follow Research Ustad for the announcement.
                </p>
              ))}

            <section
              id="resume-section"
              className="rounded-2xl border border-slate-200 bg-white">
              <h2>
                <button
                  type="button"
                  aria-expanded={resumeOpen}
                  aria-controls="resume-panel"
                  onClick={() => setResumeOpen((value) => !value)}
                  className="flex w-full items-center gap-3 rounded-2xl px-5 py-4 text-left text-[15px] text-slate-600 outline-hidden focus-visible:ring-4 focus-visible:ring-[#3A5A78]/30 sm:px-7"
                >
                  <span className="flex-1">
                    Already registered?{' '}
                    <span className="font-semibold text-[#3A5A78]">Continue where you left off</span>
                  </span>
                  <FiChevronDown
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 text-[#3A5A78] transition-transform duration-300 ${resumeOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </h2>

              <div id="resume-panel" hidden={!resumeOpen} className="px-5 pb-6 sm:px-7">
              <p className="text-sm leading-6 text-slate-500">
                Enter your registered email address and we will send a
                six-digit code.
              </p>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                  aria-label="Registered email address"
                  className={`${inputClass} min-w-0 flex-1`}
                  placeholder="Registered email address"
                  value={resumeInput}
                  onChange={(e) => {
                    setResumeInput(e.target.value);
                    setResumeNotice(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void requestResumeOtp(resumeInput);
                    }
                  }}
                />

                <button
                  type="button"
                  disabled={resumeLoading}
                  onClick={() => void requestResumeOtp(resumeInput)}
                  className="rounded-xl border-2 border-[#3A5A78] px-6 py-3 font-bold text-[#3A5A78] transition hover:bg-[#F5F8FB] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {resumeLoading ? 'Sending...' : 'Send Code'}
                </button>
              </div>

                {resumeNotice && (
                <p
                  role="status"
                  className={`mt-4 rounded-xl border px-4 py-3 text-sm leading-6 ${
                    resumeNotice.type === 'confirmed'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-900'
                  }`}
                >
                  {resumeNotice.text}
                </p>
              )}
              </div>
            </section>

            <RegistrationJourney
              // Starts again at the first unanswered stop once the draft is back.
              key={draftLoaded ? 'ready' : 'loading'}
              form={form}
              onChange={update}
              onComplete={() => void submitRegistration()}
              loading={loading}
              isOpen={isOpen}
              backHref={BASE}
            />
          </div>

          {/* --------------------------------------------- summary column */}
          <aside className="space-y-6 lg:sticky lg:top-24">
            <BoardingPassSummary
              settings={settings}
              name={form.fullName}
              status={form.academicStatus}
              intake={form.targetIntake}
            />
          </aside>
        </div>
      </div>

      <Footer />
      <PayFooter />
    </main>
  );
} 
