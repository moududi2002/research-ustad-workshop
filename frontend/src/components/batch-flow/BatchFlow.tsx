// frontend/src/components/batch-flow/BatchFlow.tsx
//
// Shared building blocks for the Batch-01 / Batch-02 registration, checkout and
// confirmation pages (same navy / rose theme as the landing + course-module pages).

import Link from 'next/link';
import Image from 'next/image';
import {
  FiAward,
  FiCalendar,
  FiCheck,
  FiClock,
  FiLock,
  FiShield,
  FiVideo,
} from 'react-icons/fi';
import {
  COURSE,
  COURSE_AWARDS,
  COURSE_FACTS,
  COURSE_SESSIONS,
  type CourseSession,
} from '@/data/researchFoundationCourse';

/* ------------------------------------------------------------------ header */

export function FlowHeader({
  label,
  backHref,
  backLabel,
}: {
  label: string;
  backHref: string;
  backLabel: string;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="container-custom flex h-16 items-center justify-between sm:h-20">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/images/RU_logo.png"
            alt="Research Ustad"
            width={48}
            height={48}
            className="h-10 w-10 sm:h-12 sm:w-12"
          />
          <div>
            <p className="font-bold leading-tight text-slate-900">Research Ustad</p>
            <p className="text-[11px] font-semibold tracking-widest text-[#3A5A78]">{label}</p>
          </div>
        </Link>

        <div className="flex items-center gap-5">
          <span className="hidden items-center gap-1.5 text-xs font-semibold text-slate-500 md:inline-flex">
            <FiLock aria-hidden="true" className="h-3.5 w-3.5" />
            Secure checkout
          </span>
          <Link
            href={backHref}
            className="text-sm font-semibold text-[#3A5A78] transition-colors hover:text-[#263D55]"
          >
            {backLabel}
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ----------------------------------------------------------------- stepper */

const STEPS = ['Registration', 'Review & Payment', 'Confirmation'];

/** current: 0 = registration, 1 = payment, 2 = confirmation, 3 = everything done. */
export function FlowStepper({ current }: { current: 0 | 1 | 2 | 3 }) {
  const mobileIndex = Math.min(current, STEPS.length - 1);

  return (
    <div>
      <ol className="flex items-center" aria-label="Registration progress">
        {STEPS.map((label, index) => {
          const done = index < current;
          const active = index === current;

          return (
            <li
              key={label}
              aria-current={active ? 'step' : undefined}
              className="flex flex-1 items-center last:flex-none"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                    done
                      ? 'border-[#F0C9BE] bg-[#F0C9BE] text-[#263D55]'
                      : active
                        ? 'border-white bg-white text-[#263D55]'
                        : 'border-white/30 text-white/60'
                  }`}
                >
                  {done ? <FiCheck aria-hidden="true" /> : index + 1}
                </span>

                <span
                  className={`hidden text-sm font-semibold sm:inline ${
                    done || active ? 'text-white' : 'text-white/60'
                  }`}
                >
                  {label}
                </span>
              </div>

              {index < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`mx-3 h-0.5 flex-1 rounded ${
                    done ? 'bg-[#F0C9BE]' : 'bg-white/20'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>

      <p className="mt-3 text-xs font-semibold text-[#F0C9BE] sm:hidden">
        Step {mobileIndex + 1} of {STEPS.length} · {STEPS[mobileIndex]}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------- hero */

export function FlowHero({
  eyebrow,
  title,
  subtitle,
  step,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  step: 0 | 1 | 2 | 3;
  children?: React.ReactNode;
}) {
  return (
    <section className="bg-[#263D55] text-white">
      <div className="container-custom pb-24 pt-10 sm:pt-14 lg:pb-28">
        <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
          <span className="h-px w-8 bg-[#F0C9BE]" aria-hidden="true" />
          {eyebrow}
        </p>

        <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl sm:leading-10 lg:leading-none">
          {title}
        </h1>

        {subtitle && (
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-200 sm:text-lg sm:leading-7">
            {subtitle}
          </p>
        )}

        {children}

        <div className="mt-8 max-w-2xl">
          <FlowStepper current={step} />
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------- card */

export function FlowCard({
  step,
  title,
  description,
  children,
  className = '',
}: {
  step?: number;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 bg-white shadow-soft ${className}`}
    >
      <header className="flex items-start gap-4 border-b border-slate-100 px-6 py-5 sm:px-8">
        {step !== undefined && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#263D55] text-sm font-bold text-white">
            {step}
          </span>
        )}

        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-[#263D55]">{title}</h2>
          {description && (
            <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
          )}
        </div>
      </header>

      <div className="px-6 py-6 sm:px-8">{children}</div>
    </section>
  );
}

/* ----------------------------------------------------------- course summary */

// Batch-01 values are the defaults; later batches pass their own.
export function CourseSummaryCard({
  className = '',
  course = COURSE,
  facts = COURSE_FACTS,
  sessions = COURSE_SESSIONS,
  scheduleNote,
}: {
  className?: string;
  course?: { name: string; batch: string };
  facts?: ReadonlyArray<{ label: string; value: string; note: string }>;
  sessions?: ReadonlyArray<CourseSession>;
  // Extra line under the schedule, e.g. a class on another weekday.
  scheduleNote?: string;
}) {
  const fact = (label: string) => facts.find((item) => item.label === label);

  const first = sessions[0];
  const last = sessions[sessions.length - 1];
  const time = fact('Session Time');
  const duration = fact('Duration');
  const classCount = new Set(sessions.map((s) => s.number)).size;

  const rows = [
    {
      icon: FiVideo,
      label: 'Live classes',
      value:
        classCount === sessions.length
          ? `${sessions.length} sessions on Zoom`
          : `${classCount} classes (${sessions.length} live sessions) on Zoom`,
    },
    {
      icon: FiCalendar,
      label: 'Schedule',
      value:
        first && last
          ? `${first.date.day} ${first.date.month} – ${last.date.day} ${last.date.month} · ${first.date.weekday}s${
              scheduleNote ? ` · ${scheduleNote}` : ''
            }`
          : 'To be announced',
    },
    {
      icon: FiClock,
      label: 'Class time',
      value: time ? `${time.value} · ${time.note}` : 'To be announced',
    },
    ...(duration
      ? [{ icon: FiClock, label: 'Duration', value: `${duration.value} per session` }]
      : []),
  ];

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft ${className}`}
    >
      <div className="bg-[#263D55] px-6 py-5 text-white">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
          {course.batch}
        </p>
        <h3 className="mt-1 font-display text-lg font-bold leading-snug">{course.name}</h3>
      </div>

      <div className="space-y-5 p-6">
        <ul className="space-y-4">
          {rows.map((row) => (
            <li key={row.label} className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F5F8FB] text-[#3A5A78]">
                <row.icon aria-hidden="true" className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {row.label}
                </p>
                <p className="text-sm font-semibold text-slate-800">{row.value}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="border-t border-slate-100 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B07468]">
            Included
          </p>
          <ul className="mt-3 space-y-2.5">
            {COURSE_AWARDS.map((award) => (
              <li key={award.title} className="flex items-start gap-2.5 text-sm text-slate-700">
                <FiAward aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#C99589]" />
                {award.title}
              </li>
            ))}
            <li className="flex items-start gap-2.5 text-sm text-slate-700">
              <FiCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#C99589]" />
              Course WhatsApp group for class links
            </li>
          </ul>
        </div>

        <p className="flex items-start gap-2.5 rounded-xl bg-[#F5F8FB] p-4 text-xs leading-5 text-slate-600">
          <FiShield aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#3A5A78]" />
          Enrollment is confirmed only after your payment is verified.
        </p>
      </div>
    </div>
  );
}