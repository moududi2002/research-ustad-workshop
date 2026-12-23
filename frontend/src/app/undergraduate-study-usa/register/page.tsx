// frontend/src/app/undergraduate-study-usa/register/page.tsx

'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiArrowRight, FiLock, FiMail } from 'react-icons/fi';

import Footer from '@/components/Footer';
import PayFooter from '@/components/PayFooter';

import {
  FlowCard,
  FlowHeader,
  FlowHero,
} from '@/components/batch-flow/BatchFlow';
import {
  RegistrationStatusBanner,
  useBatchSettings,
} from '@/components/batch-flow/RegistrationWindow';
import BoardingPassSummary from '@/components/usa-workshop/BoardingPassSummary';
import {
  USA_API,
  USA_ENGLISH_STATUSES,
  USA_GROUPS,
  USA_INTAKES,
  USA_SAT_STATUSES,
  USA_SOURCES,
  USA_STATUSES,
} from '@/data/usaUndergradRegistration';
import { USA_WORKSHOP_PATH } from '@/data/usaUndergradWorkshop';

const BASE = USA_WORKSHOP_PATH;

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      {children}
      {hint && (
        <span className="mt-1.5 block text-xs leading-5 text-slate-500">
          {hint}
        </span>
      )}
    </label>
  );
}

// One answer from a short list, as large tap targets (most visitors are on a phone).
function Choices({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-sm font-semibold text-slate-700">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-[#3A5A78]/50 has-checked:border-[#263D55] has-checked:bg-[#263D55] has-checked:text-white has-focus-visible:ring-4 has-focus-visible:ring-[#3A5A78]/25"
          >
            <input
              required
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-hidden transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10';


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

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    whatsapp: '',
    academicStatus: '',
    universityName: '',
    department: '',
    targetIntake: '',
    intendedMajor: '',
    englishTestStatus: '',
    satStatus: '',
    question: '',
    registrationSource: '',
    consent: false,
  });

  useEffect(() => {
    if (settingsFailed) toast.error('Unable to load workshop information');
  }, [settingsFailed]);

  function update(
    key: keyof typeof form,
    value: string | boolean,
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function showResumeSection() {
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

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.consent) {
      toast.error('Please accept the registration declaration');
      return;
    }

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
              className="rounded-2xl border border-slate-200 border-l-4 border-l-[#C99589] bg-white p-6 shadow-soft sm:p-7">
              <h2 className="font-display text-lg font-bold text-[#263D55]">
                Already registered?
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Lost your session or switched device? Enter your registered
                email address and we will send a six-digit code so you can
                continue where you left off.
              </p>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  maxLength={254}
                  autoComplete="email"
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

            </section>

            <form onSubmit={onSubmit} className="space-y-6">
              <FlowCard
                step={1}
                title="About you"
                description="Your confirmation, invoice and Student Portal access use this email."
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Field label="Full name *" hint="As you want it on your certificate.">
                      <input
                        required
                        minLength={3}
                        maxLength={100}
                        autoComplete="name"
                        className={inputClass}
                        placeholder="Enter your full name"
                        value={form.fullName}
                        onChange={(e) => update('fullName', e.target.value)}
                      />
                    </Field>
                  </div>

                  <Field
                    label="Email address *"
                    hint="Already have a Student Portal account? Use the same email and the workshop is added to it."
                  >
                    <input
                      required
                      type="email"
                      maxLength={254}
                      autoComplete="email"
                      className={inputClass}
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => update('email', e.target.value)}
                    />
                  </Field>

                  <Field label="WhatsApp number *" hint="Your confirmation SMS is sent to this number.">
                    <input
                      required
                      type="tel"
                      minLength={10}
                      maxLength={20}
                      pattern="\+?[0-9][0-9 \-]{8,18}"
                      title="Numbers only, for example 01712345678"
                      autoComplete="tel"
                      className={inputClass}
                      placeholder="01XXXXXXXXX"
                      value={form.whatsapp}
                      onChange={(e) => update('whatsapp', e.target.value)}
                    />
                  </Field>
                </div>
              </FlowCard>

              <FlowCard step={2} title="Your studies now">
                <div className="space-y-6">
                  <Choices
                    legend="Which describes you best? *"
                    name="academicStatus"
                    options={USA_STATUSES}
                    value={form.academicStatus}
                    onChange={(value) => update('academicStatus', value)}
                  />

                  <Choices
                    legend="Study group *"
                    name="department"
                    options={USA_GROUPS}
                    value={form.department}
                    onChange={(value) => update('department', value)}
                  />

                  <Field label="College or institution *">
                    <input
                      required
                      minLength={2}
                      maxLength={150}
                      className={inputClass}
                      placeholder="e.g. Dhaka College"
                      value={form.universityName}
                      onChange={(e) => update('universityName', e.target.value)}
                    />
                  </Field>
                </div>
              </FlowCard>

              <FlowCard
                step={3}
                title="Your USA plan"
                description="Not sure yet? Choose “Not decided yet” or “Not started”. That is why the workshop exists."
              >
                <div className="space-y-6">
                  <Choices
                    legend="When do you want to start? *"
                    name="targetIntake"
                    options={USA_INTAKES}
                    value={form.targetIntake}
                    onChange={(value) => update('targetIntake', value)}
                  />

                  <Field label="Subject you want to study">
                    <input
                      maxLength={100}
                      className={inputClass}
                      placeholder="e.g. Computer Science, Biology, Business"
                      value={form.intendedMajor}
                      onChange={(e) => update('intendedMajor', e.target.value)}
                    />
                  </Field>

                  <Choices
                    legend="IELTS, TOEFL or Duolingo *"
                    name="englishTestStatus"
                    options={USA_ENGLISH_STATUSES}
                    value={form.englishTestStatus}
                    onChange={(value) => update('englishTestStatus', value)}
                  />

                  <Choices
                    legend="SAT or ACT *"
                    name="satStatus"
                    options={USA_SAT_STATUSES}
                    value={form.satStatus}
                    onChange={(value) => update('satStatus', value)}
                  />

                  <Field label="A question for the live Q&A" hint="We collect these before the session.">
                    <textarea
                      rows={3}
                      maxLength={500}
                      className={inputClass}
                      placeholder="What do you most want answered?"
                      value={form.question}
                      onChange={(e) => update('question', e.target.value)}
                    />
                  </Field>
                </div>
              </FlowCard>

              <FlowCard step={4} title="Last step">
                <Field label="How did you hear about this workshop? *">
                  <select
                    required
                    className={inputClass}
                    value={form.registrationSource}
                    onChange={(e) => update('registrationSource', e.target.value)}
                  >
                    <option value="">Select a source</option>
                    {USA_SOURCES.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </Field>

                <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-[#F5F8FB] p-5 transition hover:border-[#3A5A78]/40">
                  <input
                    type="checkbox"
                    required
                    checked={form.consent}
                    onChange={(e) => update('consent', e.target.checked)}
                    className="mt-1 h-5 w-5 shrink-0 accent-[#3A5A78]"
                  />

                  <span className="text-sm leading-7 text-slate-700">
                    I confirm that this information is accurate. I understand that
                    my seat is confirmed only after my payment is verified. If I am
                    under 18, my parent or guardian knows about this registration.
                  </span>
                </label>
              </FlowCard>

              <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  href={BASE}
                  className="rounded-xl border border-slate-300 bg-white px-7 py-4 text-center font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Back to Workshop
                </Link>

                <button
                  type="submit"
                  disabled={loading || !isOpen}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3A5A78] px-8 py-4 font-bold text-white transition hover:bg-[#263D55] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? 'Saving Registration...' : 'Continue to Checkout'}
                  {!loading && <FiArrowRight aria-hidden="true" />}
                </button>
              </div>

              <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <FiLock aria-hidden="true" className="h-3.5 w-3.5" />
                Your information is saved securely. You will not be charged on this page.
              </p>
            </form>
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
