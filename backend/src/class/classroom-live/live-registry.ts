// backend/src/class/classroom-live/live-registry.ts
//
// Which batches run their live classroom (ice-breakers and activities) on
// this backend, and how their slugs map to the content and to the classes.
//
// The content is the Research Foundation Course content written for Batch-01
// (definitions under ./activities and ./icebreaker, slugs "fc-batch01-…").
// A batch here reuses it under its own slug prefix, so every batch has its
// own answers and its own live state:
//     fc-batch01-class02-activity1  →  rfc2026-b02-class02-activity1
//
// A course with its own content (the Undergraduate USA workshop) lists its
// activities in `activities` instead.
//
// Batch-01 itself still runs on the old classroom-backend until its course
// ends; it is not listed here.

import {
  FC_BATCH01_ACTIVITIES,
  type ActivityDefinition,
} from './activities/activities.definition';
import { USA_UNDERGRAD_ACTIVITIES, USA_UNDERGRAD_PREFIX } from './activities/definitions/usa-undergrad.activities';
import {
  FC_BATCH01_ICEBREAKERS,
  type IcebreakerDefinition,
} from './icebreaker/icebreaker.definition';

const CONTENT_PREFIX = 'fc-batch01-';

export interface LiveBatch {
  /** Slug prefix of this batch, e.g. "rfc2026-b02-". */
  prefix: string;
  /** CLASSROOM_COURSES key (class-classroom.config.ts) of this batch. */
  courseKey: string;
  /** Classroom class slug (class-01-part-1, class-02, …) of a live item. */
  classOf(rest: string): string | null;
  /** Title changes for this batch, by the slug without prefix. */
  titles?: Record<string, string>;
  /** Own activities, full slugs (default: the Batch-01 content). */
  activities?: ActivityDefinition[];
}

const pad = (n: string) => n.padStart(2, '0');

export const LIVE_BATCHES: LiveBatch[] = [
  {
    prefix: 'rfc2026-b02-',
    courseKey: 'rfc-2026-batch-02',
    // Class 01 runs in two parts in Batch-02:
    //   Part 1: ice-breaker + Activity 1
    //   Part 2: FINER Check (Activity 2) as the opening ice-breaker + Activity 3
    classOf(rest) {
      const m = /^class(\d{2})-(.+)$/.exec(rest);
      if (!m) return null;
      if (m[1] === '01') {
        return m[2] === 'icebreaker' || m[2] === 'activity1' ? 'class-01-part-1' : 'class-01-part-2';
      }
      return `class-${pad(m[1])}`;
    },
    titles: {
      'class01-activity2': 'Part 2 Ice-breaker · FINER Check',
    },
  },
  {
    // Workshop: Undergraduate Study in the USA (one live session).
    prefix: USA_UNDERGRAD_PREFIX,
    courseKey: 'usa-undergrad-workshop',
    classOf: () => 'class-01',
    activities: USA_UNDERGRAD_ACTIVITIES,
  },
];

export function liveBatchOf(slug: string): LiveBatch | undefined {
  return LIVE_BATCHES.find((b) => slug.startsWith(b.prefix));
}

/** "rfc2026-b02-class02-activity1" → "class02-activity1" */
function restOf(slug: string, batch: LiveBatch) {
  return slug.slice(batch.prefix.length);
}

/** Classroom class slug (for teacher access) of a live slug. */
export function liveClassOf(slug: string): { batch: LiveBatch; classSlug: string } | null {
  const batch = liveBatchOf(slug);
  if (!batch) return null;
  const classSlug = batch.classOf(restOf(slug, batch));
  return classSlug ? { batch, classSlug } : null;
}

function rename<T extends { slug: string; title: string }>(def: T, batch: LiveBatch, rest: string): T {
  return { ...def, slug: batch.prefix + rest, title: batch.titles?.[rest] ?? def.title };
}

export const LIVE_ACTIVITIES: ActivityDefinition[] = LIVE_BATCHES.flatMap((batch) =>
  batch.activities ??
  FC_BATCH01_ACTIVITIES.map((def) => rename(def, batch, def.slug.slice(CONTENT_PREFIX.length))),
);

export const LIVE_ICEBREAKERS: IcebreakerDefinition[] = LIVE_BATCHES.flatMap((batch) =>
  batch.activities
    ? []
    : FC_BATCH01_ICEBREAKERS.map((def) => rename(def, batch, def.slug.slice(CONTENT_PREFIX.length))),
);

const activityBySlug = new Map(LIVE_ACTIVITIES.map((d) => [d.slug, d]));
const icebreakerBySlug = new Map(LIVE_ICEBREAKERS.map((d) => [d.slug, d]));

export const findLiveActivity = (slug: string) => activityBySlug.get(slug);
export const findLiveIcebreaker = (slug: string) => icebreakerBySlug.get(slug);
