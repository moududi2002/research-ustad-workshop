// src/app/classroom/rfc-2026/batch-02/page.tsx
//
// Research Foundation Course-2026 · Batch-02: overview of the six live classes.

import type { Metadata } from 'next';
import CourseHeader from '@/components/fc-batch01/course/CourseHeader';
import CourseHero from '@/components/fc-batch01/course/CourseHero';
import ClassCard from '@/components/fc-batch01/course/ClassCard';
import { B02_COURSE_KEY, b02Cards, b02Course } from '@/data/rfc-2026-batch-02';
import { getCourseAccess } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = {
  title: `${b02Course.title} ${b02Course.year} · ${b02Course.batch}`,
  description: b02Course.tagline,
};

// LMS users only. What each card allows depends on the user (server check).
export default async function RfcBatch02Page() {
  const access = await getCourseAccess(B02_COURSE_KEY);

  return (
    <>
      <CourseHeader />
      <main>
        <CourseHero course={b02Course} />

        <section id="schedule" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Class schedule</p>
          <h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">Six live classes, one journey</h2>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {b02Cards.map((c, i) => (
              <ClassCard
                key={c.slug}
                item={c}
                index={i}
                role={access.role}
                access={access.classes.find((a) => a.slug === c.slug)}
              />
            ))}
          </div>

          <p className="mt-8 text-xs text-foreground-subtle">
            {b02Course.scheduleNote} All times are Bangladesh Standard Time (UTC+6).
          </p>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-xs text-foreground-subtle">
        © Research Ustad · {b02Course.title} {b02Course.year} · {b02Course.batch}
      </footer>
    </>
  );
}
