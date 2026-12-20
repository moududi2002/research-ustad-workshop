// frontend/src/app/research-foundation-course-2026/batch-02/register/page.tsx

'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiArrowRight, FiLock, FiMail } from 'react-icons/fi';

import Footer from '@/components/Footer';
import PayFooter from '@/components/PayFooter';

import {
  CourseSummaryCard,
  FlowCard,
  FlowHeader,
  FlowHero,
} from '@/components/batch-flow/BatchFlow';
import {
  RegistrationStatusBanner,
  dhakaDate,
  useBatchSettings,
} from '@/components/batch-flow/RegistrationWindow';
import {
  BATCH02_API,
  BATCH02_BASE_PATH,
  BATCH02_COURSE,
  BATCH02_FACTS,
  BATCH02_SESSIONS,
} from '@/data/researchFoundationCourseBatch02';

const BASE = BATCH02_BASE_PATH;

const academicStatuses = [
  'Undergraduate Student',
  "Master's Student",
  'Recent Graduate',
  'Researcher',
  'Higher Study Applicant',
  'Other',
];

const researchLevels = [
  'Complete Beginner',
  'Beginner',
  'Developing',
  'Intermediate',
  'Experienced',
];

const sources = [
  'Research Ustad Facebook Page',
  'Research Ustad Facebook Group',
  'LinkedIn',
  'WhatsApp Group',
  'Friend or Colleague',
  'University Group',
  'Faculty Member or Mentor',
  'Research Ustad Team Member',
  'Other',
];

const countries = [
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'Germany',
  'Netherlands',
  'Sweden',
  'Norway',
  'Finland',
  'Denmark',
  'Japan',
  'South Korea',
  'China',
  'Singapore',
  'Malaysia',
  'Saudi Arabia',
  'UAE',
  'Other',
];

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

function money(amount: number) {
  return `৳${Number(amount || 0).toLocaleString('en-BD')}`;
}

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-hidden transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10';


export default function Batch02RegistrationPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const { settings, failed: settingsFailed } = useBatchSettings(BATCH02_API);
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
    researchLevel: '',
    higherStudyInterest: '',
    preferredCountry: '',
    registrationSource: '',
    consent: false,
  });

  useEffect(() => {
    if (settingsFailed) toast.error('Unable to load course information');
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
      const response = await fetch(`${BATCH02_API}/resume/request`, {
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
          text: 'Your registration for this email is already confirmed. Please check your email and SMS for your enrollment confirmation and receipt.',
        });
        showResumeSection();
        return;
      }

      // No registration exists for this email.
      if (result.outcome === 'not_registered') {
        setResumeInput(email);
        setResumeNotice({
          type: 'not-registered',
          text: 'You are not registered yet. Please complete the form below to register for Batch-02.',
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
      const response = await fetch(`${BATCH02_API}/resume/verify`, {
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

    if (form.higherStudyInterest === 'Yes' && !form.preferredCountry) {
      toast.error('Please select your preferred country');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${BATCH02_API}/register`, {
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
          label="BATCH-02 REGISTRATION"
          backHref={BASE}
          backLabel="Course Details"
        />

        <section className="bg-[#263D55] pb-36 pt-12 text-center text-white sm:pt-16">
          <div className="container-custom">
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
              <span className="h-px w-8 bg-[#F0C9BE]" aria-hidden="true" />
              Research Ustad · Batch-02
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
                htmlFor="batch02ResumeOtp"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Six-digit verification code
              </label>

              <input
                id="batch02ResumeOtp"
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

  const currentFee = settings?.pricing?.currentFee;
  const originalPrice = settings?.pricing?.originalPrice;

  return (
    <main className="min-h-screen bg-[#F5F8FB] text-slate-900">
      <FlowHeader
        label="BATCH-02 REGISTRATION"
        backHref={BASE}
        backLabel="Course Details"
      />

      <FlowHero
        eyebrow="Research Foundation Course-2026 · Batch-02"
        title="Register for Batch-02"
        subtitle={
          settings?.registration.isOpen
            ? `Classes start ${dhakaDate(settings.dates.courseStartAt)}. Tell us about yourself; you can review the payable fee before paying.`
            : 'Tell us about yourself. Your details are saved securely, and you can review the payable fee before paying.'
        }
        step={0}
      />

      <div className="container-custom relative z-10 -mt-14 pb-16">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          {/* ------------------------------------------------ form column */}
          <div className="space-y-6">
            {settings && <RegistrationStatusBanner settings={settings} />}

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
                title="Personal Information"
                description="We use these details to contact you and issue your certificate."
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Field label="Full Name *">
                      <input
                        required
                        minLength={3}
                        maxLength={100}
                        className={inputClass}
                        placeholder="Enter your full name"
                        value={form.fullName}
                        onChange={(e) => update('fullName', e.target.value)}
                      />
                    </Field>
                  </div>

                  <Field label="Email Address *" hint="Your enrollment confirmation and receipt are sent here.">
                    <input
                      required
                      type="email"
                      maxLength={254}
                      className={inputClass}
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => update('email', e.target.value)}
                    />
                  </Field>

                  <Field label="WhatsApp Number *" hint="Class links are shared in the course WhatsApp group.">
                    <input
                      required
                      type="tel"
                      minLength={10}
                      maxLength={20}
                      className={inputClass}
                      placeholder="01XXXXXXXXX"
                      value={form.whatsapp}
                      onChange={(e) => update('whatsapp', e.target.value)}
                    />
                  </Field>
                </div>
              </FlowCard>

              <FlowCard step={2} title="Academic Information">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Academic Status *">
                    <select
                      required
                      className={inputClass}
                      value={form.academicStatus}
                      onChange={(e) => update('academicStatus', e.target.value)}
                    >
                      <option value="">Select your status</option>
                      {academicStatuses.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </Field>

                  <Field label="University / Institution *">
                    <input
                      required
                      minLength={2}
                      maxLength={150}
                      className={inputClass}
                      placeholder="University name"
                      value={form.universityName}
                      onChange={(e) => update('universityName', e.target.value)}
                    />
                  </Field>

                  <div className="sm:col-span-2">
                    <Field label="Department / Discipline">
                      <input
                        maxLength={150}
                        className={inputClass}
                        placeholder="e.g. Computer Science"
                        value={form.department}
                        onChange={(e) => update('department', e.target.value)}
                      />
                    </Field>
                  </div>
                </div>
              </FlowCard>

              <FlowCard step={3} title="Research Background">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Research Knowledge Level *">
                    <select
                      required
                      className={inputClass}
                      value={form.researchLevel}
                      onChange={(e) => update('researchLevel', e.target.value)}
                    >
                      <option value="">Select your level</option>
                      {researchLevels.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Interested in Higher Study? *">
                    <select
                      required
                      className={inputClass}
                      value={form.higherStudyInterest}
                      onChange={(e) => update('higherStudyInterest', e.target.value)}
                    >
                      <option value="">Select an option</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </Field>

                  {form.higherStudyInterest === 'Yes' && (
                    <div className="sm:col-span-2">
                      <Field label="Preferred Country">
                        <select
                          className={inputClass}
                          value={form.preferredCountry}
                          onChange={(e) => update('preferredCountry', e.target.value)}
                        >
                          <option value="">Select a country</option>
                          {countries.map((item) => (
                            <option key={item}>{item}</option>
                          ))}
                        </select>
                      </Field>
                    </div>
                  )}
                </div>
              </FlowCard>

              <FlowCard step={4} title="Registration Information">
                <Field label="How did you hear about Research Ustad? *">
                  <select
                    required
                    className={inputClass}
                    value={form.registrationSource}
                    onChange={(e) => update('registrationSource', e.target.value)}
                  >
                    <option value="">Select a source</option>
                    {sources.map((item) => (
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
                    I confirm that the information provided is accurate. I
                    understand that submitting this form does not confirm my
                    enrollment. My enrollment will be subject to successful
                    payment verification and applicable course requirements.
                  </span>
                </label>
              </FlowCard>

              <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  href={BASE}
                  className="rounded-xl border border-slate-300 bg-white px-7 py-4 text-center font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Back to Course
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
            {currentFee != null && (
              <div className="rounded-2xl border border-[#C99589]/40 bg-white p-6 shadow-soft">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B07468]">
                  Course fee
                </p>

                <div className="mt-2 flex items-baseline gap-3">
                  <span className="font-display text-4xl font-extrabold text-[#263D55]">
                    {money(currentFee)}
                  </span>

                  {originalPrice != null && originalPrice > currentFee && (
                    <span className="text-lg text-slate-400 line-through">
                      {money(originalPrice)}
                    </span>
                  )}
                </div>

                {settings && (
                  <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Early Bird ({money(settings.pricing.earlyBirdFee)})</dt>
                      <dd className="text-right font-semibold text-slate-800">
                        until {dhakaDate(settings.dates.earlyBirdEndsAt)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Regular fee</dt>
                      <dd className="font-semibold text-slate-800">{money(settings.pricing.regularFee)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Registration closes</dt>
                      <dd className="text-right font-semibold text-slate-800">
                        {dhakaDate(settings.dates.registrationClosesAt)}
                      </dd>
                    </div>
                  </dl>
                )}

                <p className="mt-3 text-xs leading-5 text-slate-500">
                  Coupon codes can be applied at checkout. The final payable
                  amount is shown before you pay.
                </p>
              </div>
            )}

            <CourseSummaryCard
              course={BATCH02_COURSE}
              facts={BATCH02_FACTS}
              sessions={BATCH02_SESSIONS}
              scheduleNote="Class-01 Part 2 on Tue 19 JAN"
            />
          </aside>
        </div>
      </div>

      <Footer />
      <PayFooter />
    </main>
  );
} 
