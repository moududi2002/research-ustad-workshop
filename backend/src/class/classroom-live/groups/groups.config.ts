// backend/src/class/classroom-live/groups/groups.config.ts
//
// Activities that students do in virtual groups, per batch.
//
// Groups run on this backend for every batch, Batch-01 included: students
// are recognised by their LMS login. (The rest of the Batch-01 live
// classroom still runs on the old classroom-backend.)

import { FC_BATCH01_ACTIVITIES, type GapMatrixDefinition } from '../activities/activities.definition';

export interface GroupActivity {
  slug: string;
  title: string;
  /** CLASSROOM_COURSES key and class page: who is enrolled, who teaches it. */
  courseKey: string;
  classSlug: string;
  defaultDurationSec: number;
  papers: GapMatrixDefinition['papers'];
  fields: GapMatrixDefinition['fields'];
  modelAnswer: GapMatrixDefinition['modelAnswer'];
}

/** A group counts as full with this many; then the next group opens. */
export const GROUP_SIZE = 3;
/** Seats 4 and 5: used only when every group is full (late students). */
export const GROUP_MAX = 5;
/** Groups shown to students at a time. */
export const GROUPS_SHOWN = 5;
export const DEFAULT_GROUP_COUNT = 20;
/** Homework: new groups open for every student who has none, up to this many. */
export const HOMEWORK_GROUP_COUNT = 60;
export const HOMEWORK_MAX_DAYS = 30;
/** The pen can be taken over when its holder has not typed for this long. */
export const PEN_IDLE_MS = 10_000;

const BATCHES = [
  { prefix: 'fc-batch01-', courseKey: 'fc-batch01' },
  { prefix: 'rfc2026-b02-', courseKey: 'rfc-2026-batch-02' },
];

const CONTENT: { rest: string; classSlug: string; defaultDurationSec: number }[] = [
  { rest: 'class02-activity3', classSlug: 'class-02', defaultDurationSec: 18 * 60 },
];

function content(rest: string): GapMatrixDefinition {
  const def = FC_BATCH01_ACTIVITIES.find((d) => d.slug === `fc-batch01-${rest}`);
  if (!def || def.kind !== 'gap-matrix') throw new Error(`No group content for ${rest}`);
  return def;
}

export const GROUP_ACTIVITIES: GroupActivity[] = BATCHES.flatMap((b) =>
  CONTENT.map((c) => {
    const def = content(c.rest);
    return {
      slug: b.prefix + c.rest,
      title: def.title,
      courseKey: b.courseKey,
      classSlug: c.classSlug,
      defaultDurationSec: c.defaultDurationSec,
      papers: def.papers,
      fields: def.fields,
      modelAnswer: def.modelAnswer,
    };
  }),
);

const bySlug = new Map(GROUP_ACTIVITIES.map((a) => [a.slug, a]));
export const findGroupActivity = (slug: string) => bySlug.get(slug);

/* ---------------- Code names */

const ADJECTIVES = [
  'Curious', 'Brave', 'Clever', 'Calm', 'Bright', 'Swift', 'Gentle', 'Bold',
  'Wise', 'Happy', 'Quiet', 'Sunny', 'Lucky', 'Witty', 'Kind', 'Keen',
];
const ANIMALS: [string, string][] = [
  ['Owl', '🦉'], ['Fox', '🦊'], ['Panda', '🐼'], ['Tiger', '🐯'], ['Dolphin', '🐬'],
  ['Koala', '🐨'], ['Penguin', '🐧'], ['Rabbit', '🐰'], ['Turtle', '🐢'], ['Whale', '🐳'],
  ['Parrot', '🦜'], ['Butterfly', '🦋'], ['Deer', '🦌'], ['Eagle', '🦅'], ['Hedgehog', '🦔'],
  ['Swan', '🦢'], ['Octopus', '🐙'], ['Bee', '🐝'], ['Lion', '🦁'], ['Peacock', '🦚'],
];

/** A random code name that is not in `used` (320 names, then numbered). */
export function pickCodeName(used: Set<string>): { code: string; emoji: string } {
  const free: { code: string; emoji: string }[] = [];
  for (const a of ADJECTIVES) {
    for (const [animal, emoji] of ANIMALS) {
      const code = `${a} ${animal}`;
      if (!used.has(code)) free.push({ code, emoji });
    }
  }
  if (free.length) return free[Math.floor(Math.random() * free.length)];
  return { code: `Researcher ${used.size + 1}`, emoji: '🔎' };
}
