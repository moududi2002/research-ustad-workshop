// src/components/fc-batch01/course/CourseHero.tsx
'use client';

import { motion } from 'framer-motion';
import { FiCalendar, FiClock, FiExternalLink, FiUsers, FiVideo } from 'react-icons/fi';
import { fcCourse } from '@/data/fc-batch01/course';

type Course = typeof fcCourse;

const factsOf = (c: Course) => [
  { icon: FiCalendar, label: c.format },
  { icon: FiClock, label: `${c.day} · ${c.time}` },
  { icon: FiVideo, label: `Live on ${c.platform} · ${c.sessionLength}` },
  { icon: FiUsers, label: c.audience },
];

// `course` defaults to Batch-01; later batches pass their own.
export default function CourseHero({ course = fcCourse }: { course?: Course }) {
  const facts = factsOf(course);
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-accent-soft/70 via-background to-background" />
      <HeroArt />

      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <motion.span
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="inline-flex items-center gap-2 rounded-full border border-accent/30! bg-surface px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-accent"
        >
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
          {course.batch} · {course.year}
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.05 }}
          className="mt-5 max-w-3xl font-serif text-4xl font-medium leading-tight tracking-tight sm:text-5xl lg:text-6xl"
        >
          {course.title}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.12 }}
          className="mt-5 max-w-2xl text-base leading-relaxed text-foreground-muted sm:text-lg"
        >
          {course.tagline}
        </motion.p>

        <motion.ul
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.2 }}
          className="mt-8 flex flex-wrap gap-2.5"
        >
          {facts.map(({ icon: I, label }) => (
            <li
              key={label}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm text-foreground-muted shadow-sm"
            >
              <I className="h-4 w-4 text-accent" aria-hidden />
              {label}
            </li>
          ))}
        </motion.ul>

        <motion.a
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
          href={course.scheduleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent"
        >
          Official course schedule
          <FiExternalLink className="h-3.5 w-3.5" aria-hidden />
        </motion.a>
      </div>
    </section>
  );
}

/** Decorative "journey" line with five milestones — one per class. */
function HeroArt() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 520 360"
      className="pointer-events-none absolute right-4 top-10 -z-10 hidden w-[460px] xl:right-10 opacity-80 lg:block"
      fill="none"
    >
      <motion.path
        d="M24 320 C 140 320, 120 220, 220 220 S 330 120, 400 120 S 470 40, 494 30"
        stroke="rgb(var(--accent) / 0.35)"
        strokeWidth="3"
        strokeDasharray="8 10"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2, ease: 'easeInOut' }}
      />
      {[
        [24, 320],
        [150, 262],
        [260, 196],
        [400, 120],
        [494, 30],
      ].map(([x, y], i) => (
        <motion.g
          key={i}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.4 + i * 0.3, type: 'spring', stiffness: 220, damping: 16 }}
          style={{ originX: `${x}px`, originY: `${y}px` }}
        >
          <circle cx={x} cy={y} r="18" fill="rgb(var(--surface))" stroke="rgb(var(--accent))" strokeWidth="3" />
          <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="rgb(var(--accent))">
            {i + 1}
          </text>
        </motion.g>
      ))}
    </svg>
  );
}
