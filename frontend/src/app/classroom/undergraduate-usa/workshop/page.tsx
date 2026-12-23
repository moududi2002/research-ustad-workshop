// src/app/classroom/undergraduate-usa/workshop/page.tsx
//
// Classroom page of the workshop: one session with its slides and PDF.

import type { Metadata } from 'next';
import Link from 'next/link';
import { PiArrowRightBold, PiFilePdfBold } from 'react-icons/pi';
import CourseHeader from '@/components/fc-batch01/course/CourseHeader';
import UsaIcon from '@/components/usa-undergrad/UsaIcon';
import { USA_CLASSROOM_KEY, USA_CLASS_SLUG, USA_DECK_PATH } from '@/data/usa-undergrad/activities';
import { USA_MODULES, USA_WORKSHOP } from '@/data/usaUndergradWorkshop';
import type { UsaIconName } from '@/data/usa-undergrad/slides';
import { getCourseAccess } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = { title: `${USA_WORKSHOP.title}: classroom`, robots: { index: false } };

const ICONS: UsaIconName[] = ['academic', 'search', 'coins', 'send', 'passport', 'path'];

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

// LMS users only. What is offered depends on the user (server check).
export default async function UsaWorkshopClassroomPage() {
  const access = await getCourseAccess(USA_CLASSROOM_KEY);
  const cls = access.classes.find((c) => c.slug === USA_CLASS_SLUG);
  const button = 'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 text-base font-bold transition-colors';

  return (
    <>
      <CourseHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="rounded-3xl bg-[#1d3048] px-6 py-9 text-white sm:px-12 sm:py-14">
          <h1 className="max-w-3xl font-serif text-4xl font-extrabold! leading-[1.05] sm:text-6xl">{USA_WORKSHOP.title}</h1>
          <p className="mt-4 text-xl font-semibold text-[#ffc145] sm:text-2xl">{USA_WORKSHOP.subtitle}</p>
          <p className="mt-6 text-base text-[#c0cfdf]">
            {cls?.startsAt ? `${when(cls.startsAt)}, Bangladesh time` : 'The date will appear here when it is in the routine.'}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {cls?.canOpen && (
              <Link href={USA_DECK_PATH} className={`${button} bg-[#ffc145] text-[#1d3048] hover:bg-[#ffd27a]`}>
                Open slides <PiArrowRightBold className="h-5 w-5" aria-hidden />
              </Link>
            )}
            {cls?.canDownload && (
              <a href={`${USA_DECK_PATH}/print`} target="_blank" rel="noopener noreferrer" className={`${button} border-2 border-white/60! text-white hover:bg-white/10`}>
                <PiFilePdfBold className="h-5 w-5" aria-hidden /> Slides as PDF
              </a>
            )}
            {!cls?.canOpen && !cls?.canDownload && access.role === 'student' && (
              <p className="rounded-2xl bg-white/10 px-5 py-3.5 text-base">
                {access.deck?.studentPdf === false ? 'The slides are shown during the live session.' : 'You can download the slides here after the live session.'}
              </p>
            )}
          </div>
        </section>

        <h2 className="mt-12 font-serif text-3xl">What the session covers</h2>
        <ol className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {USA_MODULES.map((m, i) => (
            <li key={m.number} className="flex gap-4">
              <UsaIcon name={ICONS[i] ?? 'star'} className="h-12 w-12 shrink-0 text-accent" />
              <div>
                <p className="text-lg font-bold leading-snug">{m.title}</p>
                <p className="mt-1 text-[15px] leading-relaxed text-foreground-muted">{m.topics.slice(0, 3).join(', ')}</p>
              </div>
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}
