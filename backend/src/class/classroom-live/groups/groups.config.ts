// backend/src/class/classroom-live/groups/groups.config.ts
//
// Activities that students do in virtual groups, per batch.
//
// Groups run on this backend for every batch, Batch-01 included: students
// are recognised by their LMS login. (The rest of the Batch-01 live
// classroom still runs on the old classroom-backend.)

import { FC_BATCH01_ACTIVITIES, type GapMatrixDefinition } from '../activities/activities.definition';

/** detective: read papers and find a gap (Class 02) · designer: design a study (Class 03) */
export type GroupKind = 'detective' | 'designer';

export interface GroupField {
  key: string;
  label: string;
  maxLength: number;
  evidence?: boolean;
  /** default text · choice: one of `options` · multi: several, joined with MULTI_SEP */
  type?: 'text' | 'choice' | 'multi';
  options?: string[];
  /** multi: at least this many */
  min?: number;
}
export const MULTI_SEP = ' · ';

export interface GroupActivity {
  slug: string;
  kind: GroupKind;
  title: string;
  /** CLASSROOM_COURSES key and class page: who is enrolled, who teaches it. */
  courseKey: string;
  classSlug: string;
  defaultDurationSec: number;
  papers: GapMatrixDefinition['papers'];
  fields: GroupField[];
  /** The answer the class votes on. A group that wrote it is submitted when the vote opens. */
  mainField: string;
  modelAnswer?: GapMatrixDefinition['modelAnswer'];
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
  { rest: 'class03-activity3', classSlug: 'class-03', defaultDurationSec: 12 * 60 },
];

type Content = Pick<GroupActivity, 'kind' | 'title' | 'papers' | 'fields' | 'mainField' | 'modelAnswer'>;

function content(rest: string): Content {
  const def = FC_BATCH01_ACTIVITIES.find((d) => d.slug === `fc-batch01-${rest}`);
  if (def?.kind === 'gap-matrix') {
    const { title, papers, fields, modelAnswer } = def;
    return { kind: 'detective', title, papers, fields, mainField: 'gap', modelAnswer };
  }
  if (def?.kind === 'design-swap') {
    return {
      kind: 'designer',
      title: 'Activity 03 · Research Designer',
      papers: [],
      fields: [
        {
          key: 'scenario',
          label: 'Research problem',
          type: 'choice',
          maxLength: 200,
          options: def.scenarios.map((s) => `${s.id} · ${s.title}`),
        },
        ...def.fields.map((f) => ({ ...f, maxLength: f.maxLength ?? 200 })),
      ],
      mainField: 'rq',
    };
  }
  throw new Error(`No group content for ${rest}`);
}

export const GROUP_ACTIVITIES: GroupActivity[] = BATCHES.flatMap((b) =>
  CONTENT.map((c) => {
    return {
      ...content(c.rest),
      slug: b.prefix + c.rest,
      courseKey: b.courseKey,
      classSlug: c.classSlug,
      defaultDurationSec: c.defaultDurationSec,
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
