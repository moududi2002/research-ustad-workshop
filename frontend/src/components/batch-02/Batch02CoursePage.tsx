// frontend/src/components/batch-02/Batch02CoursePage.tsx
//
// One page for Batch-02: what the course is, what each class builds, the
// full schedule with topics and speakers, the routine PDF, fees and awards.
// Fee, dates and open / closed come live from the batch settings.

'use client';

import Link from 'next/link';
import Image from 'next/image';
import {
  FiArrowRight,
  FiAward,
  FiBookOpen,
  FiCalendar,
  FiCheck,
  FiCheckSquare,
  FiFileText,
  FiLayers,
  FiMessageCircle,
  FiVideo,
} from 'react-icons/fi';

import Footer from '@/components/Footer';
import PayFooter from '@/components/PayFooter';
import Reveal from '@/components/course-module/Reveal';
import SessionAccordion from '@/components/course-module/SessionAccordion';
import DownloadScheduleButton from '@/components/course-module/DownloadScheduleButton';
import {
  RegistrationStatusBanner,
  dhakaDate,
  money,
  useBatchSettings,
} from '@/components/batch-flow/RegistrationWindow';
import {
  BATCH02_API,
  BATCH02_AWARDS,
  BATCH02_BASE_PATH,
  BATCH02_COURSE,
  BATCH02_FACTS,
  BATCH02_OUTCOMES,
  BATCH02_SESSIONS,
} from '@/data/researchFoundationCourseBatch02';

const BASE = BATCH02_BASE_PATH;

const CERTIFICATE_RULE =
  'Given to participants who meet the attendance and assignment requirements set by Research Ustad.';

const AWARD_RULE =
  'The top 2 learners are chosen by how actively they take part in class, how well they complete the weekly assignments, and the quality of their final proposal.';

// What each class builds toward the final proposal (key: class or class-part).
const CLASS_GOALS: Record<string, { outcome: string; complete: string; covers: string[] }> = {
  '1-1': {
    outcome: 'tell research apart from searching and test a question with FINER.',
    complete: 'A first research question checked against the FINER criteria.',
    covers: ['Research fundamentals', 'Types & quality of research'],
  },
  '1-2': {
    outcome: 'map the full research journey and plan your own research goal.',
    complete: 'One clear research question for your own topic.',
    covers: ['Research workflow', 'Research ethics', 'Career roadmap'],
  },
  '2': {
    outcome: 'compare three papers on your question and spot a research gap.',
    complete: 'A comparison of three papers on your research question.',
    covers: ['Topic selection', 'Literature review'],
  },
  '3': {
    outcome: 'choose a suitable method and draft your proposal.',
    complete: 'A first draft of your proposal with your chosen method.',
    covers: ['Research methodology', 'Academic writing: proposal'],
  },
  '4': {
    outcome: 'read the results of a small data example and explain what they mean.',
    complete: 'A short written explanation of the results from a small data example.',
    covers: ['Data analysis with Python', 'Experimental design'],
  },
  '5': {
    outcome: 'revise your proposal using feedback and use AI tools responsibly.',
    complete: 'Your final 1–2 page proposal, revised after feedback.',
    covers: ['AI tools for research', 'Overleaf & writing tools'],
  },
};

const goalKey = (number: number, part?: number) => (part ? `${number}-${part}` : String(number));

const NAV = [
  { href: '#overview', label: 'Overview' },
  { href: '#schedule', label: 'Schedule' },
  { href: '#fees', label: 'Fees' },
];

function SectionHeading({
  eyebrow,
  title,
  children,
  center = false,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  center?: boolean;
}) {
  return (
    <div className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B07468]">{eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#263D55] sm:text-4xl">
        {title}
      </h2>
      {children}
    </div>
  );
}

export default function Batch02CoursePage() {
  const { settings, loading } = useBatchSettings(BATCH02_API);

  const isOpen = settings?.registration.isOpen ?? false;
  const notStarted = settings?.registration.closedReason === 'not_started';
  const batch = BATCH02_COURSE.batch;

  const ctaLabel = isOpen
    ? `Register for ${batch}`
    : notStarted
      ? `Registration opens ${dhakaDate(settings?.dates.registrationOpensAt)}`
      : settings
        ? 'Registration Closed'
        : loading
          ? 'Loading...'
          : 'Please refresh the page';

  const Cta = ({ className }: { className: string }) =>
    isOpen ? (
      <Link href={`${BASE}/register`} className={className}>
        {ctaLabel}
        <FiArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    ) : (
      <span className="inline-flex items-center rounded-xl bg-white/15 px-7 py-4 font-bold text-white">
        {ctaLabel}
      </span>
    );

  return (
    <main className="min-h-screen bg-white text-slate-900">
      {/* Header */}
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
              <p className="font-bold leading-tight">Research Ustad</p>
              <p className="text-[11px] tracking-widest text-[#3A5A78]">LEARNING ACADEMY</p>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-6" aria-label="Page sections">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hidden text-sm font-semibold text-slate-600 transition-colors hover:text-[#263D55] md:inline"
              >
                {item.label}
              </a>
            ))}
            {isOpen ? (
              <Link
                href={`${BASE}/register`}
                className="rounded-xl bg-[#3A5A78] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#263D55] sm:px-5 sm:py-3"
              >
                Enroll Now
              </Link>
            ) : (
              <a
                href="#schedule"
                className="rounded-xl border border-[#3A5A78] px-4 py-2.5 text-sm font-bold text-[#3A5A78] sm:px-5 sm:py-3"
              >
                View Schedule
              </a>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#263D55] text-white">
        <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-[#C99589]/20 blur-3xl" aria-hidden="true" />

        <div className="container-custom relative grid gap-12 pb-28 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:pb-32">
          <div>
            <Reveal>
              <p className="inline-flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
                <span className="h-px w-8 bg-[#F0C9BE]" aria-hidden="true" />
                Research Ustad · {batch}
              </p>
            </Reveal>

            <Reveal delay={100}>
              <h1 className="mt-6 font-display text-4xl font-extrabold leading-tight sm:text-5xl sm:leading-none lg:text-6xl lg:leading-none">
                {BATCH02_COURSE.name}
              </h1>
            </Reveal>

            <Reveal delay={200}>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-200">
                Turn your research idea into a short proposal you can discuss with a supervisor,
                in five live classes.
              </p>

              <div className="mt-6 max-w-xl rounded-2xl border border-white/15 bg-white/10 px-5 py-4">
                <p className="font-semibold text-white">
                  5 live Zoom classes · Every Saturday · Class-01 in two parts
                </p>
                <p className="mt-1 text-sm text-[#F0C9BE]">
                  8:00 PM (20:00) Bangladesh time (UTC+6) · Part 2 of Class-01 on Tuesday
                </p>
              </div>
            </Reveal>

            <Reveal delay={300}>
              <div className="hero-btns mt-10 flex flex-wrap gap-4">
                <Cta className="hero-btn hero-btn-solid" />
                <a href="#schedule" className="hero-btn hero-btn-plain">
                  Course Outline and Schedule
                </a>
              </div>
            </Reveal>
          </div>

          {/* Fee card */}
          <Reveal delay={200}>
            <div id="fees" className="scroll-mt-24 rounded-3xl border border-white/15 bg-white/10 p-7 shadow-2xl backdrop-blur-sm">
              <p className="text-sm font-bold uppercase tracking-widest text-[#F0C9BE]">Course Investment</p>

              {loading ? (
                <p className="mt-5 text-slate-300">Loading current fee...</p>
              ) : settings ? (
                <>
                  <div className="mt-5 flex items-end gap-3">
                    <span className="text-5xl font-extrabold">{money(settings.pricing.currentFee)}</span>
                    {settings.pricing.originalPrice > settings.pricing.currentFee && (
                      <span className="pb-2 text-xl text-slate-300 line-through">
                        {money(settings.pricing.originalPrice)}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-sm text-slate-300">
                    {settings.pricing.pricingType === 'early_bird'
                      ? 'Early Bird Registration Fee'
                      : 'Regular Registration Fee'}
                  </p>

                  <dl className="mt-7 space-y-3 border-t border-white/15 pt-5 text-sm">
                    {settings.dates.registrationOpensAt && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-slate-300">Registration Opens</dt>
                        <dd className="text-right font-bold">{dhakaDate(settings.dates.registrationOpensAt)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-300">Early Bird Deadline</dt>
                      <dd className="text-right font-bold">{dhakaDate(settings.dates.earlyBirdEndsAt)}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-300">Registration Closes</dt>
                      <dd className="text-right font-bold">{dhakaDate(settings.dates.registrationClosesAt)}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-300">Course Starts</dt>
                      <dd className="text-right font-bold">{dhakaDate(settings.dates.courseStartAt)}</dd>
                    </div>
                  </dl>

                  <div className="mt-6">
                    <RegistrationStatusBanner settings={settings} tone="dark" />
                  </div>
                </>
              ) : (
                <p className="mt-5 text-sm text-amber-200">Course information is temporarily unavailable.</p>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Facts strip */}
      <section aria-label="Course at a glance" className="relative z-10 -mt-14">
        <div className="container-custom">
          <Reveal>
            <dl className="grid grid-cols-2 border border-slate-200 bg-white shadow-soft sm:grid-cols-3 lg:grid-cols-6">
              {BATCH02_FACTS.map((fact) => (
                <div
                  key={fact.label}
                  className="border-b border-r border-slate-200 p-5 last:border-r-0 sm:p-6 lg:border-b-0"
                >
                  <dt className="text-xs font-bold uppercase tracking-widest text-slate-500">{fact.label}</dt>
                  <dd className="mt-2 font-display text-2xl font-extrabold text-[#263D55]">
                    {fact.label === 'Course Fee' && settings ? money(settings.pricing.currentFee) : fact.value}
                  </dd>
                  <dd className="mt-1 text-xs text-slate-500">
                    {fact.label === 'Course Fee' && settings
                      ? `${settings.pricing.pricingType === 'early_bird' ? 'Early Bird' : 'Regular'} · Regular ${money(settings.pricing.regularFee)}`
                      : fact.note}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* About */}
      <section id="overview" className="scroll-mt-24 py-20 lg:py-24">
        <div className="container-custom grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-7">
            <SectionHeading eyebrow="About the Course" title="A structured roadmap for first-time researchers" />
            <p className="mt-6 text-base leading-8 text-slate-600">{BATCH02_COURSE.description}</p>
          </Reveal>

          <Reveal delay={150} className="lg:col-span-5">
            <div className="border-t-2 border-[#263D55] bg-[#F5F8FB] p-7">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B07468]">Target Audience</p>
              <p className="mt-3 font-display text-xl font-bold text-[#263D55]">{BATCH02_COURSE.audience}</p>

              <ul className="mt-5 space-y-3">
                {BATCH02_COURSE.audienceFocus.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-[15px] text-slate-700">
                    <FiCheck className="h-4 w-4 shrink-0 text-[#3A5A78]" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>

              <p className="mt-6 border-t border-slate-200 pt-5 text-sm leading-6 text-slate-500">
                {BATCH02_COURSE.medium}
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Class by class */}
      <section className="bg-[#F5F8FB] py-20 lg:py-24">
        <div className="container-custom">
          <Reveal>
            <SectionHeading eyebrow="Class by class" title="Five classes, one proposal" center>
              <p className="mt-5 leading-8 text-slate-600">
                Each class builds on the last, so by the end you have your own mini research
                proposal. Class-01 is taught in two parts: Saturday and the following Tuesday.
              </p>
            </SectionHeading>
          </Reveal>

          <ol className="mx-auto mt-12 max-w-4xl space-y-4">
            {BATCH02_SESSIONS.map((session) => {
              const key = goalKey(session.number, session.part);
              const goal = CLASS_GOALS[key];

              return (
                <li key={key}>
                  <Reveal className="flex gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
                    <div className="w-14 shrink-0 text-center sm:w-16">
                      <span className="block text-xs font-bold uppercase tracking-widest text-[#3A5A78]">
                        {session.date.month}
                      </span>
                      <span className="block font-display text-3xl font-extrabold leading-none text-[#263D55]">
                        {session.date.day}
                      </span>
                      <span className="mt-1 block text-[11px] text-slate-500">{session.date.weekday}</span>
                    </div>

                    <div className="min-w-0 flex-1 border-l border-slate-200 pl-5">
                      <p className="text-xs font-bold uppercase tracking-widest text-[#C99589]">
                        Class {String(session.number).padStart(2, '0')}
                        {session.part ? ` · Part ${session.part}` : ''}
                      </p>

                      {goal && (
                        <>
                          <p className="mt-2 text-base font-bold leading-snug text-[#263D55]">
                            After this class, you can {goal.outcome}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-2">
                            {goal.covers.map((item) => (
                              <span key={item} className="rounded-full bg-[#F5F8FB] px-3 py-1 text-xs text-[#3A5A78]">
                                {item}
                              </span>
                            ))}
                          </div>

                          <dl className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
                            <div>
                              <dt className="inline font-semibold text-slate-800">In-class activity: </dt>
                              <dd className="inline">{session.activity}</dd>
                            </div>
                            <div>
                              <dt className="inline font-semibold text-slate-800">What you’ll complete: </dt>
                              <dd className="inline">{goal.complete}</dd>
                            </div>
                          </dl>
                        </>
                      )}
                    </div>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Full schedule (course module) */}
      <section id="schedule" className="scroll-mt-24 border-t border-slate-200 bg-white py-20 lg:py-24">
        <div className="container-custom">
          <Reveal>
            <SectionHeading eyebrow="Course Module & Schedule" title="Topics, activities and speakers">
              <p className="mt-4 text-base text-slate-500">
                Open a session to see its topics, activity and speakers. The schedule is tentative
                and may be updated.
              </p>
            </SectionHeading>
          </Reveal>

          <Reveal delay={100} className="mt-12">
            <SessionAccordion sessions={BATCH02_SESSIONS} />
          </Reveal>

          <Reveal delay={150} className="mt-10 text-center">
            <DownloadScheduleButton
              course={BATCH02_COURSE}
              facts={BATCH02_FACTS}
              sessions={BATCH02_SESSIONS}
              basePath={BASE}
            />
            <p className="mt-3 inline-flex items-center gap-2 text-xs text-slate-500">
              <FiCalendar aria-hidden="true" />
              Full routine with dates, topics and speakers (PDF)
            </p>
          </Reveal>
        </div>
      </section>

      {/* Included + award */}
      <section className="bg-[#F5F8FB] py-20 lg:py-24">
        <div className="container-custom">
          <Reveal>
            <SectionHeading eyebrow="What you get" title="Included with your enrollment" />
          </Reveal>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <Reveal>
              <div className="relative h-full overflow-hidden rounded-2xl border border-[#3A5A78]/15 bg-white p-6 shadow-xs sm:p-7">
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-[#3A5A78] via-[#7895AC] to-[#C99589]" />

                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#F0F5F8] text-[#3A5A78]">
                    <FiLayers aria-hidden="true" size={23} />
                  </span>
                  <h3 className="text-xl font-bold tracking-tight text-[#333456]">What is Included?</h3>
                </div>

                <ul className="mt-5 divide-y divide-[#3A5A78]/10">
                  {[
                    { Icon: FiVideo, text: 'Five live Zoom classes at 8:00 PM (UTC+6); Class-01 in two parts' },
                    { Icon: FiCheckSquare, text: 'A weekly task that builds your own proposal' },
                    { Icon: FiBookOpen, text: 'Learning resources and guided activities' },
                    { Icon: FiMessageCircle, text: 'Official course WhatsApp group' },
                    { Icon: FiFileText, text: `Certificate: ${CERTIFICATE_RULE}` },
                  ].map(({ Icon, text }) => (
                    <li key={text} className="flex items-start gap-3 py-3 text-sm leading-6 text-slate-600 last:pb-0">
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#F5F8FB] text-[#3A5A78]">
                        <Icon aria-hidden="true" size={15} />
                      </span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="relative isolate flex h-full flex-col justify-center overflow-hidden rounded-2xl bg-linear-to-br from-[#333456] via-[#334D69] to-[#3A5A78] p-6 text-white shadow-xs sm:p-7">
                <div className="mb-6 grid h-16 w-16 place-items-center rounded-2xl border border-[#EACB88]/50 bg-[#EACB88]/10 text-[#F2D595]">
                  <FiAward aria-hidden="true" size={35} strokeWidth={1.6} />
                </div>

                <h3 className="max-w-sm text-2xl font-bold leading-tight tracking-tight">
                  {BATCH02_AWARDS[1]?.title ?? 'Outstanding Research Learner Award'}
                </h3>

                <div aria-hidden="true" className="my-4 h-0.5 w-12 rounded-full bg-[#EACB88]" />

                <p className="text-sm leading-7 text-slate-200">{AWARD_RULE}</p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Learning outcomes */}
      <section className="py-20 lg:py-24">
        <div className="container-custom">
          <Reveal>
            <SectionHeading eyebrow="Learning Outcomes" title="What you will be able to do">
              <p className="mt-4 text-base text-slate-500">After completing this course, participants will be able to:</p>
            </SectionHeading>
          </Reveal>

          <ol className="mt-12 grid border-t border-slate-200 md:grid-cols-2 md:gap-x-16">
            {BATCH02_OUTCOMES.map((outcome, index) => (
              <li key={outcome} className="border-b border-slate-200">
                <Reveal delay={(index % 2) * 100} className="flex items-baseline gap-5 py-6">
                  <span className="font-display text-2xl font-extrabold text-[#C99589]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="text-base leading-7 text-slate-700">{outcome}</span>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Call to action */}
      <section className="bg-[#263D55] py-16 text-white lg:py-20">
        <div className="container-custom">
          <Reveal className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Take your first step toward independent research.
              </h2>
              <p className="mt-3 text-slate-300">
                {BATCH02_COURSE.name} · {batch}
                {settings ? ` · Classes start ${dhakaDate(settings.dates.courseStartAt)}` : ''}
              </p>
            </div>

            <Cta className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#C99589] px-8 py-4 font-bold text-[#263D55] transition-colors hover:bg-[#ddb2a7]" />
          </Reveal>
        </div>
      </section>

      <Footer />
      <PayFooter />
    </main>
  );
}
