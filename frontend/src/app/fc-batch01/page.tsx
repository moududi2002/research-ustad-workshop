// src/app/fc-batch01/page.tsx
//
// Research Foundation Course — Batch 01: overview of the five classes.

import type { Metadata } from 'next';
import CourseHeader from '@/components/fc-batch01/course/CourseHeader';
import CourseHero from '@/components/fc-batch01/course/CourseHero';
import ClassCard from '@/components/fc-batch01/course/ClassCard';
import { fcClasses, fcCourse } from '@/data/fc-batch01';
import { getCourseAccess } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = {
  title: `${fcCourse.title} ${fcCourse.year} · ${fcCourse.batch}`,
  description: fcCourse.tagline,
};

// LMS users only. What each card allows depends on the user (server check).
export default async function FcBatch01Page() {
  const access = await getCourseAccess();
  const ready = fcClasses.filter((c) => c.status === 'available').length;

  return (
    <>
      <CourseHeader />
      <main>
        <CourseHero />

        <section id="schedule" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Class schedule</p>
              <h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">Five classes, one journey</h2>
            </div>
            <div className="w-full max-w-xs">
              <div className="flex justify-between text-xs text-foreground-subtle">
                <span>Slides published</span>
                <span className="font-mono">
                  {ready}/{fcClasses.length}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${(ready / fcClasses.length) * 100}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {fcClasses.map((c, i) => (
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
            {fcCourse.scheduleNote} All times are Bangladesh Standard Time (UTC+6).
          </p>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-xs text-foreground-subtle">
        © Research Ustad · {fcCourse.title} {fcCourse.year} · {fcCourse.batch}
      </footer>
    </>
  );
}
