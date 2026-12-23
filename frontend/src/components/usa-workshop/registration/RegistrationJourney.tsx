// frontend/src/components/usa-workshop/registration/RegistrationJourney.tsx
//
// The registration questions as four stops. The page owns the answers and
// sends them; this component decides which stop is open and what is missing.

'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'framer-motion';
import {
  FiArrowRight,
  FiAward,
  FiBook,
  FiBookOpen,
  FiEdit3,
  FiGlobe,
  FiHome,
  FiLock,
  FiMail,
  FiMoreHorizontal,
  FiPhone,
  FiRepeat,
  FiTool,
  FiUser,
  FiUsers,
} from 'react-icons/fi';

import {
  USA_ENGLISH_STATUSES,
  USA_GROUPS,
  USA_INTAKES,
  USA_SAT_STATUSES,
  USA_SOURCES,
  USA_STATUSES,
} from '@/data/usaUndergradRegistration';

import JourneySection, { FOLD_MS, sectionId } from './JourneySection';
import { CardChoice, CertificateName, LineChoice, LongTextField, PillChoice, TextField, fieldId } from './fields';
import { SECTION_KEYS, errorOf, intakeNote, suggestEmail, type FormKey, type RegistrationForm } from './formRules';

// Same order as USA_STATUSES.
const STATUS_ICONS = [FiEdit3, FiBook, FiAward, FiGlobe, FiTool, FiRepeat, FiUsers, FiMoreHorizontal];
const SUBJECTS = ['Computer Science', 'Engineering', 'Biology', 'Business', 'Economics', 'Psychology'];
const LAST = SECTION_KEYS.length - 1;

/** Questions that read differently for a parent or a university student. */
function wordingFor(status: string) {
  if (status === 'Parent / Guardian') {
    return {
      group: 'Your child’s study group',
      school: 'Your child’s college or institution',
      example: 'e.g. Dhaka College',
      start: 'When does your child want to start?',
      subject: 'Subject your child wants to study',
    };
  }
  const university = status.startsWith('Undergraduate');
  return {
    group: university ? 'Your HSC group' : 'Your study group',
    school: university ? 'Your current university' : 'Your college or institution',
    example: university ? 'e.g. University of Dhaka' : 'e.g. Dhaka College',
    start: 'When do you want to start?',
    subject: 'Subject you want to study',
  };
}

export default function RegistrationJourney({
  form,
  onChange,
  onComplete,
  loading,
  isOpen,
  backHref,
}: {
  form: RegistrationForm;
  onChange: (key: FormKey, value: string | boolean) => void;
  onComplete: () => void;
  loading: boolean;
  isOpen: boolean;
  backHref: string;
}) {
  const reduced = useReducedMotion();
  // Starts at the first stop that still needs an answer.
  const [open, setOpen] = useState(() => {
    const first = SECTION_KEYS.findIndex((keys) => keys.some((key) => errorOf(key, form)));
    return first === -1 ? LAST : first;
  });
  // Answers whose problems may be shown: left after typing, or skipped by Continue.
  const [checked, setChecked] = useState<Partial<Record<FormKey, boolean>>>({});
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const answered = SECTION_KEYS.map((keys) => keys.filter((key) => !errorOf(key, form)).length);
  const done = SECTION_KEYS.map((keys, i) => answered[i] === keys.length);
  const reachable = (index: number) => done.slice(0, index).every(Boolean);

  const words = wordingFor(form.academicStatus);
  const emailFix = suggestEmail(form.email);

  const check = (key: FormKey) => setChecked((previous) => ({ ...previous, [key]: true }));
  const shownError = (key: FormKey) => (checked[key] ? errorOf(key, form) : null);

  /** Opens a stop, then brings it into view once the other one has folded. */
  function goTo(index: number, focus: string = `#${sectionId(index)} h2 button`) {
    setOpen(index);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => {
        const toField = focus.startsWith(`#${fieldId('')}`) && !focus.includes(' ');
        const target = document.querySelector<HTMLElement>(focus);
        target?.focus({ preventScroll: true });
        (toField ? target?.closest('fieldset') ?? target : document.getElementById(sectionId(index)))?.scrollIntoView({
          behavior: reduced ? 'auto' : 'smooth',
          block: toField ? 'center' : 'start',
        });
      },
      reduced || index === open ? 0 : FOLD_MS + 20,
    );
  }

  // Continue and the Enter key both arrive here.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    // The open stop first; on the last stop, everything again.
    const keys = open === LAST ? SECTION_KEYS.flat() : SECTION_KEYS[open];
    const missing = keys.find((key) => errorOf(key, form));

    if (missing) {
      setChecked((previous) => ({ ...previous, ...Object.fromEntries(keys.map((key) => [key, true])) }));
      goTo(SECTION_KEYS.findIndex((section) => section.includes(missing)), `#${fieldId(missing)}`);
      return;
    }

    if (open === LAST) {
      if (isOpen) onComplete();
      return;
    }

    // After an edit, return to the first stop that still needs an answer.
    const next = done.findIndex((ok, i) => i > open && !ok);
    goTo(next === -1 ? LAST : next);
  }

  const text = (key: Exclude<FormKey, 'consent'>) => ({
    name: key,
    value: form[key],
    onValue: (value: string) => onChange(key, value),
    onBlur: () => form[key].trim() && check(key),
    error: shownError(key),
    valid: Boolean(form[key].trim()) && Boolean(checked[key]) && !errorOf(key, form),
  });

  const choice = (key: Exclude<FormKey, 'consent'>) => ({
    name: key,
    value: form[key],
    onValue: (value: string) => onChange(key, value),
    error: shownError(key),
  });

  const section = (index: number) => ({
    index,
    open: open === index,
    done: done[index],
    reachable: reachable(index),
    progress: answered[index] / SECTION_KEYS[index].length,
    onOpen: () => open !== index && goTo(index),
  });

  const nextButton = (
    <button
      type="submit"
      className="group mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3A5A78] px-7 py-4 font-bold text-white outline-hidden transition hover:bg-[#263D55] focus-visible:ring-4 focus-visible:ring-[#3A5A78]/40 active:scale-[0.98] sm:w-auto"
    >
      Continue
      <FiArrowRight aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
    </button>
  );

  return (
    <MotionConfig reducedMotion="user">
      <form onSubmit={onSubmit} noValidate>
        <ol className="space-y-4">
          <JourneySection
            {...section(0)}
            title="About you"
            description="Your confirmation, invoice and Student Portal access use these details."
            summary={[form.fullName.trim(), form.email.trim(), form.whatsapp.trim()].join(', ')}
          >
            <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
              <TextField
                {...text('fullName')}
                label="Full name"
                hint="Write it the way you want it on your certificate."
                icon={FiUser}
                placeholder="Enter your full name"
                maxLength={100}
                autoComplete="name"
                autoCapitalize="words"
              />
              <CertificateName name={form.fullName} />
              <TextField
                {...text('email')}
                label="Email address"
                hint="Already use the Student Portal? Enter the same email and the workshop is added to your account."
                icon={FiMail}
                type="email"
                placeholder="you@example.com"
                maxLength={254}
                autoComplete="email"
              >
                {emailFix && (
                  <button
                    type="button"
                    onClick={() => onChange('email', emailFix)}
                    className="mt-2 text-left text-sm font-semibold text-[#9A5F53] underline underline-offset-2"
                  >
                    Did you mean {emailFix}?
                  </button>
                )}
              </TextField>
              <TextField
                {...text('whatsapp')}
                label="WhatsApp number"
                hint="Your confirmation SMS is sent to this number."
                icon={FiPhone}
                type="tel"
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                maxLength={20}
                autoComplete="tel"
              />
            </div>
            {nextButton}
          </JourneySection>

          <JourneySection
            {...section(1)}
            title="Your studies now"
            description="So the examples in the session fit the students who join."
            summary={[form.academicStatus, form.department, form.universityName.trim()].join(', ')}
          >
            <div className="space-y-7">
              <CardChoice {...choice('academicStatus')} legend="Which describes you best?" options={USA_STATUSES} icons={STATUS_ICONS} />
              <PillChoice {...choice('department')} legend={words.group} options={USA_GROUPS} />
              <TextField {...text('universityName')} label={words.school} icon={FiHome} placeholder={words.example} maxLength={150} />
            </div>
            {nextButton}
          </JourneySection>

          <JourneySection
            {...section(2)}
            title="Your USA plan"
            description="Not sure yet? Say so. That is what the workshop is for."
            summary={[form.targetIntake, form.intendedMajor.trim()].filter(Boolean).join(', ')}
          >
            <div className="space-y-8">
              <LineChoice
                {...choice('targetIntake')}
                legend={words.start}
                options={USA_INTAKES}
                aside="Not decided yet"
                note={intakeNote(form.targetIntake)}
              />
              <TextField
                {...text('intendedMajor')}
                label={words.subject}
                optional
                icon={FiBookOpen}
                placeholder="Type a subject or tap one below"
                maxLength={100}
              >
                <div className="mt-3 flex flex-wrap gap-2">
                  {SUBJECTS.map((subject) => {
                    const on = form.intendedMajor.trim() === subject;
                    return (
                      <button
                        key={subject}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onChange('intendedMajor', on ? '' : subject)}
                        className={`min-h-[38px] rounded-full px-3.5 text-sm font-medium outline-hidden transition-colors duration-200 focus-visible:ring-4 focus-visible:ring-[#3A5A78]/30 ${
                          on ? 'bg-[#F0C9BE] text-[#263D55]' : 'bg-[#EAF0F6] text-[#3A5A78] hover:bg-[#DCE5ED]'
                        }`}
                      >
                        {subject}
                      </button>
                    );
                  })}
                </div>
              </TextField>
              <LineChoice {...choice('englishTestStatus')} legend="IELTS, TOEFL or Duolingo" options={USA_ENGLISH_STATUSES} />
              <LineChoice {...choice('satStatus')} legend="SAT or ACT" options={USA_SAT_STATUSES} aside="Not planning to take it" />
              <LongTextField
                name="question"
                label="A question for the live Q&A"
                hint="We collect these before the session."
                placeholder="What do you most want answered?"
                maxLength={500}
                value={form.question}
                onValue={(value) => onChange('question', value)}
              />
            </div>
            {nextButton}
          </JourneySection>

          <JourneySection
            {...section(3)}
            last
            title="Confirm and continue"
            description="One question, then the payment page."
            summary={form.registrationSource}
          >
            <PillChoice {...choice('registrationSource')} legend="How did you hear about this workshop?" options={USA_SOURCES} />

            <label
              className={`mt-7 flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-colors duration-200 has-focus-visible:ring-4 has-focus-visible:ring-[#3A5A78]/30 sm:p-5 ${
                form.consent
                  ? 'border-[#3A5A78] bg-[#EAF0F6]'
                  : shownError('consent')
                    ? 'border-red-400 bg-white'
                    : 'border-slate-200 bg-[#F5F8FB] hover:border-[#3A5A78]/50'
              }`}
            >
              <input
                type="checkbox"
                id={fieldId('consent')}
                checked={form.consent}
                onChange={(e) => onChange('consent', e.target.checked)}
                aria-invalid={shownError('consent') ? true : undefined}
                aria-describedby={shownError('consent') ? 'usa-consent-note' : undefined}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#263D55]"
              />
              <span className="text-[15px] leading-6 text-slate-700">
                I confirm that this information is accurate. I understand that my seat is confirmed only after my payment is
                verified. If I am under 18, my parent or guardian knows about this registration.
                {shownError('consent') && (
                  <span id="usa-consent-note" role="alert" className="mt-1 block text-sm font-medium text-red-700">
                    {shownError('consent')}
                  </span>
                )}
              </span>
            </label>

            <button
              type="submit"
              disabled={loading || !isOpen}
              className="group mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3A5A78] px-8 py-4 font-bold text-white outline-hidden transition hover:bg-[#263D55] focus-visible:ring-4 focus-visible:ring-[#3A5A78]/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <motion.span
                    aria-hidden="true"
                    className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                  />
                  Saving registration...
                </>
              ) : (
                <>
                  Continue to Checkout
                  <FiArrowRight aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" />
                </>
              )}
            </button>
            <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-slate-500">
              <FiLock aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              You will not be charged on this page.
            </p>
          </JourneySection>
        </ol>
      </form>

      <Link href={backHref} className="ml-10 inline-block text-sm font-semibold text-[#3A5A78] hover:underline sm:ml-14">
        Back to Workshop
      </Link>
    </MotionConfig>
  );
}
