// frontend/src/app/research-foundation-course-2026/page.tsx

'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import Footer from '@/components/Footer';
import PayFooter from '@/components/PayFooter';
import { COURSE_SESSIONS } from '@/data/researchFoundationCourse';
import { FiArrowRight } from 'react-icons/fi';

import {
  FiAward,
  FiBookOpen,
  FiCheckSquare,
  FiFileText,
  FiLayers,
  FiMessageCircle,
  FiVideo,
} from 'react-icons/fi';

type CourseSettings = {
  courseName: string;
  batchName: string;
  pricing: {
    currency: string;
    earlyBirdFee: number;
    regularFee: number;
    currentFee: number;
    originalPrice: number;
    pricingType: string;
  };
  dates: {
    earlyBirdEndsAt: string;
    registrationClosesAt: string;
    courseStartAt: string;
  };
  registration: {
    isOpen: boolean;
    closedReason: string | null;
  };
};

const BASE ='/research-foundation-course-2026';

// TODO: certificate-এর attendance/assignment-এর নির্দিষ্ট শর্ত final হলে এখানে বদলাও।
const CERTIFICATE_RULE =
  'Given to participants who meet the attendance and assignment requirements set by Research Ustad.';

const AWARD_RULE =
  'The top 2 learners are chosen by how actively they take part in class, how well they complete the weekly assignments, and the quality of their final proposal.';

const SESSION_DETAILS: Record<
  number,
  { outcome: string; inClass: string; complete: string; covers: string[] }
> = {
  1: {
    outcome: 'write a clear research question for a topic you care about.',
    inClass: 'Mapping your research goals',
    complete: 'One clear research question for your own topic.',
    covers: ['Research fundamentals', 'Research ethics', 'Career roadmap'],
  },
  2: {
    outcome: 'compare three papers on your question and spot a research gap.',
    inClass: 'Identify a research gap from selected papers',
    complete: 'A comparison of three papers on your research question.',
    covers: ['Topic selection', 'Literature review'],
  },
  3: {
    outcome: 'choose a suitable method and draft your proposal.',
    inClass: 'Design a methodology for a sample research problem',
    complete: 'A first draft of your proposal with your chosen method.',
    covers: ['Research methodology', 'Academic writing: proposal'],
  },
  4: {
    outcome: 'read the results of a small data example and explain what they mean.',
    inClass: 'Explore a sample dataset, from data to experimental evaluation',
    complete: 'A short written explanation of the results from a small data example.',
    covers: ['Data analysis with Python', 'Experimental design'],
  },
  5: {
    outcome: 'revise your proposal using feedback and use AI tools responsibly.',
    inClass: 'Live demo of an AI-assisted research workflow, from idea to literature review',
    complete: 'Your final 1–2 page proposal, revised after feedback.',
    covers: ['AI tools for research', 'Overleaf & writing tools'],
  },
};

const money = (amount: number) =>
  `৳${Number(amount).toLocaleString('en-BD')}`;

const dateText = (value?: string) => {
  if (!value) return 'To be announced';

  return new Date(value).toLocaleDateString('en-BD', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  });
};

export default function ResearchFoundationPage() {
  const [settings, setSettings] =
    useState<CourseSettings | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/course/batch-01/settings', {
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Unable to load course information');
        }

        return response.json();
      })
      .then(setSettings)
      .catch((error) => {
        console.error(error);
      })
      .finally(() => setLoading(false));
  }, []);

  const isOpen = settings?.registration?.isOpen ?? false;

  return (
    <main className="min-h-screen bg-[#F5F8FB] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="container-custom flex h-20 items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/RU_logo.png"
              alt="Research Ustad"
              width={48}
              height={48}
            />
            <div>
              <p className="font-bold">Research Ustad</p>
              <p className="text-xs tracking-widest text-[#3A5A78]">
                LEARNING ACADEMY
              </p>
            </div>
          </Link>

          <Link
            href={isOpen ? `${BASE}/register` : '/'}
            className="rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white"
          >
            {isOpen ? 'Enroll Now' : 'Back to Home'}
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#263D55] text-white">
        <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-[#C99589]/20 blur-3xl" />

        <div className="container-custom relative grid gap-12 py-20 lg:grid-cols-2 lg:items-center lg:py-28">
          <div>
            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-[#F0C9BE]">
              Research Ustad · Batch-01
            </span>

            <h1 className="mt-7 font-display text-4xl font-extrabold leading-tight sm:text-5xl sm:leading-none">
              Research Foundation Course-2026
            </h1>

            <p className="mt-6 text-lg leading-8 text-slate-200">
              Over five Saturdays, turn your research idea into a short proposal
              you can discuss with a supervisor.
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              You finish with a 1–2 page mini research proposal on a topic of your choice.
            </p>

            <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 px-5 py-4">
              <p className="font-semibold text-white">
                5 live Zoom classes · Every Saturday · 90–120 minutes per class
              </p>
              <p className="mt-1 text-sm text-[#F0C9BE]">
                8:00 PM (20:00) Bangladesh time (UTC+6)
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {['Beginner Friendly', 'Certificate'].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/20 px-4 py-2 text-sm"
                >
                  {item}
                </span>
              ))}
            </div>

         <div className="hero-btns mt-10 flex flex-wrap gap-4">
            {isOpen ? (
              <Link
                href={`${BASE}/register`}
                className="hero-btn hero-btn-solid"
              >
                Register for Batch-01
              </Link>
            ) : (
              <span className="rounded-xl bg-white/15 px-7 py-4 font-bold text-white">
                {settings
                  ? 'Registration Closed'
                  : loading
                    ? 'Loading...'
                    : 'Please refresh the page'}
              </span>
            )}

            <a
              href={`${BASE}/course-module`}
              className="hero-btn hero-btn-plain"
            >
              Course Outline and Schedule
            </a>
          </div>
          </div>

          <div className="rounded-3xl border border-white/15 bg-white/10 p-7 shadow-2xl backdrop-blur-sm">
            <p className="text-sm font-bold uppercase tracking-widest text-[#F0C9BE]">
              Course Investment
            </p>

            {loading ? (
              <p className="mt-5 text-slate-300">
                Loading current fee...
              </p>
            ) : settings ? (
              <>
                <div className="mt-5 flex items-end gap-3">
                  <span className="text-5xl font-extrabold">
                    {money(settings.pricing.currentFee)}
                  </span>
                  {settings.pricing.originalPrice >
                    settings.pricing.currentFee && (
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

                <div className="mt-8 space-y-4 border-t border-white/15 pt-6 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-300">Early Bird Deadline</span>
                    <strong>{dateText(settings.dates.earlyBirdEndsAt)}</strong>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-slate-300">Registration Closes</span>
                    <strong>{dateText(settings.dates.registrationClosesAt)}</strong>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-slate-300">Course Starts</span>
                    <strong>{dateText(settings.dates.courseStartAt)}</strong>
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-5 text-sm text-amber-200">
                Course information is temporarily unavailable.
              </p>
            )}

            {!loading && settings && !isOpen && (
              <div className="mt-7 rounded-xl border border-amber-200/20 bg-amber-200/10 p-4 text-sm leading-6 text-amber-100">
                We are no longer taking registration. Try for Batch-02.
              </div>
            )}
          </div>
        </div>
      </section>

      <section
        id="course-details"
        className="container-custom py-20"
      >
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-[#3A5A78]">
            About the Course
          </p>

          <h2 className="mt-3 font-display text-3xl font-extrabold">
            Five Saturdays, one proposal
          </h2>

          <p className="mt-5 leading-8 text-slate-600">
            Designed for undergraduate and MSc students who want to start
            research but are unsure where to begin. Each class builds on the
            last, so by the end you have your own mini research proposal.
          </p>
        </div>

        <ol className="mx-auto mt-12 max-w-4xl space-y-4">
          {COURSE_SESSIONS.map((session) => {
            const detail = SESSION_DETAILS[session.number];

            return (
              <li
                key={session.number}
                className="flex gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
              >
                <div className="w-14 shrink-0 text-center sm:w-16">
                  <span className="block text-xs font-bold uppercase tracking-widest text-[#3A5A78]">
                    {session.date.month}
                  </span>
                  <span className="block font-display text-3xl font-extrabold leading-none text-[#263D55]">
                    {session.date.day}
                  </span>
                  <span className="mt-1 block text-[11px] text-slate-500">
                    {session.date.weekday}
                  </span>
                </div>

                <div className="min-w-0 flex-1 border-l border-slate-200 pl-5">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#C99589]">
                    Session {String(session.number).padStart(2, '0')} · {session.tag}
                  </p>

                  <p className="mt-2 text-base font-bold leading-snug text-[#263D55]">
                    After this class, you can {detail.outcome}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {detail.covers.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-[#F5F8FB] px-3 py-1 text-xs text-[#3A5A78]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>

                  <dl className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
                    <div>
                      <dt className="inline font-semibold text-slate-800">In-class activity: </dt>
                      <dd className="inline">{detail.inClass}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-slate-800">What you’ll complete: </dt>
                      <dd className="inline">{detail.complete}</dd>
                    </div>
                  </dl>
                </div>
              </li>
            );
          })}
        </ol>

        <p className="mt-6 text-center text-sm">
                  <div className="mt-8 text-center">
          <Link
            href={`${BASE}/course-module#schedule`}
            className="group inline-flex items-center gap-2 rounded-xl border-2 border-[#3A5A78] bg-white px-7 py-3.5 text-sm font-bold text-[#3A5A78] shadow-xs transition hover:bg-[#3A5A78] hover:text-white focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#3A5A78] focus-visible:ring-offset-2"
          >
            See full schedule, topics and speakers
            <FiArrowRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
        {/* What's included */}
        <div className="group relative overflow-hidden rounded-2xl border border-[#3A5A78]/15 bg-white p-6 shadow-xs hover:shadow-lg motion-safe:transition-[transform,box-shadow] motion-safe:duration-300 motion-safe:hover:-translate-y-1 sm:p-7">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-[#3A5A78] via-[#7895AC] to-[#C99589]"
          />

          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#F0F5F8] text-[#3A5A78] motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-rotate-6">
              <FiLayers aria-hidden="true" size={23} />
            </span>

            <h3 className="text-xl font-bold tracking-tight text-[#333456]">
              What is Included?
            </h3>
          </div>

          <ul className="mt-5 divide-y divide-[#3A5A78]/10">
            {[
              {
                Icon: FiVideo,
                text: 'Five live Zoom classes, every Saturday at 8:00 PM (UTC+6)',
              },
              {
                Icon: FiCheckSquare,
                text: 'A weekly task that builds your own proposal',
              },
              {
                Icon: FiBookOpen,
                text: 'Learning resources and guided activities',
              },
              {
                Icon: FiMessageCircle,
                text: 'Official course WhatsApp group',
              },
              {
                Icon: FiFileText,
                text: <>Certificate: {CERTIFICATE_RULE}</>,
              },
            ].map(({ Icon, text }, index) => (
              <li
                key={index}
                className="flex items-start gap-3 py-3 text-sm leading-6 text-slate-600 last:pb-0"
              >
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#F5F8FB] text-[#3A5A78]">
                  <Icon aria-hidden="true" size={15} />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Outstanding Research Learner Award */}
        <div className="group relative isolate flex flex-col justify-center overflow-hidden rounded-2xl bg-linear-to-br from-[#333456] via-[#334D69] to-[#3A5A78] p-6 text-white shadow-xs hover:shadow-lg motion-safe:transition-[transform,box-shadow] motion-safe:duration-300 motion-safe:hover:-translate-y-1 sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 -z-10 h-52 w-52 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 -z-10 h-36 w-36 rounded-full border border-white/10"
          />

          <div className="relative mb-6 grid h-16 w-16 place-items-center overflow-hidden rounded-2xl border border-[#EACB88]/50 bg-[#EACB88]/10 text-[#F2D595]">
            <FiAward
              aria-hidden="true"
              size={35}
              strokeWidth={1.6}
              className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:rotate-6"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-[-30%] left-0 hidden w-5 -translate-x-10 rotate-[-25deg] bg-white/25 blur-xs motion-safe:block motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:translate-x-24"
            />
          </div>

          <h3 className="max-w-sm text-2xl font-bold leading-tight tracking-tight">
            Outstanding Research Learner Award
          </h3>

          <div
            aria-hidden="true"
            className="my-4 h-0.5 w-12 origin-left rounded-full bg-[#EACB88] motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-x-150"
          />

          <p className="text-sm leading-7 text-slate-200">
            {AWARD_RULE}
          </p>
        </div>
      </div>

        <div className="mt-12 text-center">
          {isOpen ? (
            <Link
              href={`${BASE}/register`}
              className="inline-flex rounded-xl bg-[#3A5A78] px-8 py-4 font-bold text-white hover:bg-[#2d465e]"
            >
              Start Registration
            </Link>
          ) : (
            <p className="font-semibold text-slate-600">
              We are no longer taking registration. Try for Batch-02.
            </p>
          )}
        </div>
      </section>

      <Footer />
      <PayFooter />
    </main>
  );
}