// src/data/rfc-2026-batch-02/index.ts
//
// Research Foundation Course-2026 · Batch-02 classroom.
//
// Same slides and activities as Batch-01 (src/data/fc-batch01), re-targeted:
//   - live slugs   fc-batch01-…    → rfc2026-b02-… (own answers, LMS backend)
//   - page paths   /fc-batch01/…   → /classroom/rfc-2026/batch-02/…
//   - dates        Batch-01 dates  → Batch-02 dates
//   - Class 01 runs in two parts:
//       Part 1 (Sat 16 Jan) — cover … FINER (ice-breaker + Activity 1)
//       Part 2 (Tue 19 Jan) — FINER Check as ice-breaker, workflow … end (Activity 3)
// The Batch-01 data itself is not changed.

import {
  class01Meta,
  class01Slides,
  class02Meta,
  class02Slides,
  class03Meta,
  class03Slides,
  class04Meta,
  class04Slides,
  class05Meta,
  class05Slides,
  fcClasses,
  fcCourse,
} from '@/data/fc-batch01';
import type { FcClassCard, FcDeckMeta, FcSlide } from '@/data/fc-batch01';
import { slugForPrefix } from '@/lib/fc-batch01/live-scope';

export const B02_COURSE_KEY = 'rfc-2026-batch-02';
export const B02_BASE = '/classroom/rfc-2026/batch-02';
const B02_PREFIX = 'rfc2026-b02-';

/* ------------------------------------------------------------------ */
/* Text transform                                                      */
/* ------------------------------------------------------------------ */

// One pass, so a mapped date is never mapped again (B01 class 05 = 16 Jan).
const DATES: Record<string, string> = {
  '19 December 2026': '16 January 2027',
  '26 December 2026': '23 January 2027',
  '2 January 2027': '30 January 2027',
  '9 January 2027': '6 February 2027',
  '16 January 2027': '13 February 2027',
  '19 Dec 2026': '16 Jan 2027',
  '26 Dec 2026': '23 Jan 2027',
  '2 Jan 2027': '30 Jan 2027',
  '9 Jan 2027': '6 Feb 2027',
  '16 Jan 2027': '13 Feb 2027',
};
const DATE_RE = new RegExp(`(?<!\\d)(${Object.keys(DATES).join('|')})`, 'g');

// Class 01 student pages: which part of Batch-02 they belong to.
const CLASS01_PART: Record<string, 'part-1' | 'part-2'> = {
  join: 'part-1',
  'activity-1': 'part-1',
  'activity-2': 'part-2',
  'activity-3': 'part-2',
};

type Part = 'part-1' | 'part-2';

function mapPath(path: string, part: Part): string {
  const m = /^\/fc-batch01(?=$|[/#?])(.*)$/.exec(path);
  if (!m) return path;
  const rest = m[1];
  const c1 = /^\/class-01(?=$|[/#?])(\/([^/#?]+))?(.*)$/.exec(rest);
  if (c1) {
    const page = c1[2];
    const p = page && CLASS01_PART[page] ? CLASS01_PART[page] : part;
    return `${B02_BASE}/class-01-${p}${page ? `/${page}` : ''}${c1[3]}`;
  }
  return `${B02_BASE}${rest}`;
}

function mapString(s: string, part: Part): string {
  if (s.startsWith('fc-batch01-')) return slugForPrefix(s, B02_PREFIX);
  if (s.startsWith('/fc-batch01')) return mapPath(s, part);
  return s
    .replace(DATE_RE, (d) => DATES[d] ?? d)
    .replace(/Batch 01/g, 'Batch 02')
    .replace(/Batch-01/g, 'Batch-02');
}

function mapDeep<T>(value: T, part: Part): T {
  if (typeof value === 'string') return mapString(value, part) as T;
  if (Array.isArray(value)) return value.map((v) => mapDeep(v, part)) as T;
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = mapDeep(v, part);
    return out as T;
  }
  return value;
}

/* ------------------------------------------------------------------ */
/* Course                                                              */
/* ------------------------------------------------------------------ */

export const b02Course = {
  ...fcCourse,
  slug: B02_COURSE_KEY,
  batch: 'Batch 02',
  format: '5 sessions · 6 live classes',
  day: 'Saturdays (Class 01 · Part 2 on Tuesday)',
  scheduleUrl: 'https://workshop.researchustad.org/research-foundation-course-2026/batch-02',
};

/* ------------------------------------------------------------------ */
/* Class 01 — two parts                                                */
/* ------------------------------------------------------------------ */

const PART1_TITLE = 'Research Mindset: Understanding Research and Research Quality';
const PART2_TITLE = 'The Complete Research Journey: Workflow, Ethics and Your Roadmap';
const PART2_DATE = 'Tuesday, 19 January 2027';

const cut = (id: string) => class01Slides.findIndex((s) => s.id === id);
const finerAt = cut('activity-2');
const workflowAt = cut('workflow');
const qaAt = cut('qa');

const b01Cover = class01Slides[0];
const b01Finer = class01Slides[finerAt];
const b01Qa = class01Slides[qaAt];

const part1Raw: FcSlide[] = [
  ...class01Slides.slice(0, finerAt).map((s) =>
    s.kind === 'cover' ? { ...s, session: 'Session 01 · Part 1', title: PART1_TITLE } : s,
  ),
  b01Qa.kind === 'closing'
    ? {
        ...b01Qa,
        next: {
          label: 'Next · Session 01 · Part 2',
          title: PART2_TITLE,
          date: `${PART2_DATE} · 8:00 PM (BST)`,
        },
      }
    : b01Qa,
  ...class01Slides.slice(qaAt + 1),
];

const part2Raw: FcSlide[] = [
  b01Cover.kind === 'cover'
    ? {
        ...b01Cover,
        session: 'Session 01 · Part 2',
        title: PART2_TITLE,
        subtitle: 'From a good question to a sound, ethical research plan and your own research roadmap.',
        date: PART2_DATE,
        notes: 'Welcome back. Warm up with the FINER Check, then continue the journey from workflow to your roadmap.',
      }
    : b01Cover,
  b01Finer.kind === 'activity-finer'
    ? { ...b01Finer, label: 'Ice-breaker', badge: 'Ice-breaker', title: 'FINER Check' }
    : b01Finer,
  ...class01Slides.slice(workflowAt),
];

function deck(meta: FcDeckMeta, slides: FcSlide[], slug: string, part: Part, extra?: Partial<FcDeckMeta>) {
  return {
    meta: mapDeep({ ...meta, ...extra, slug, exitHref: B02_BASE, printHref: `${B02_BASE}/${slug}/print` }, part),
    slides: mapDeep(slides, part),
  };
}

export interface B02Class {
  slug: string;
  label: string;
  meta: FcDeckMeta;
  slides: FcSlide[];
}

const P1: Part = 'part-1';

export const B02_CLASSES: B02Class[] = [
  {
    label: 'Class 01 · Part 1',
    ...deck(class01Meta, part1Raw, 'class-01-part-1', 'part-1', {
      session: 'Session 01 · Part 1',
      title: PART1_TITLE,
    }),
    slug: 'class-01-part-1',
  },
  {
    label: 'Class 01 · Part 2',
    ...deck(class01Meta, part2Raw, 'class-01-part-2', 'part-2', {
      session: 'Session 01 · Part 2',
      title: PART2_TITLE,
      date: PART2_DATE,
    }),
    slug: 'class-01-part-2',
  },
  { label: 'Class 02', ...deck(class02Meta, class02Slides, 'class-02', P1), slug: 'class-02' },
  { label: 'Class 03', ...deck(class03Meta, class03Slides, 'class-03', P1), slug: 'class-03' },
  { label: 'Class 04', ...deck(class04Meta, class04Slides, 'class-04', P1), slug: 'class-04' },
  { label: 'Class 05', ...deck(class05Meta, class05Slides, 'class-05', P1), slug: 'class-05' },
];

export const b02Class = (slug: string) => B02_CLASSES.find((c) => c.slug === slug);

/* ------------------------------------------------------------------ */
/* Course page cards                                                   */
/* ------------------------------------------------------------------ */

const b01Card = (slug: string) => fcClasses.find((c) => c.slug === slug)!;

export const b02Cards: FcClassCard[] = B02_CLASSES.map((c) => {
  const base = c.slug.startsWith('class-01') ? b01Card('class-01') : b01Card(c.slug);
  const part1 = c.slug === 'class-01-part-1';
  const part2 = c.slug === 'class-01-part-2';
  const card = mapDeep(base, P1);
  return {
    ...card,
    slug: c.slug,
    shortTitle: part1 ? 'Class 01 · Part 1' : part2 ? 'Class 01 · Part 2' : `${c.label} · ${card.shortTitle}`,
    title: c.meta.title,
    date: part2 ? 'Tue, 19 Jan 2027' : card.date,
    topics: part1
      ? ['What research is & why it matters', 'Types of research', 'Quality of research & FINER']
      : part2
        ? ['FINER Check (ice-breaker)', 'Workflow, ethics & AI use', 'Challenges & career roadmap']
        : card.topics,
    href: `${B02_BASE}/${c.slug}`,
  };
});
