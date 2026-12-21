// backend/src/class/classroom-live/activities/activities.definition.ts
//
// Research Foundation Course — Batch 01 · live in-class activities.
// Content lives in code so the slide, the student pages and the API
// always agree. Keep ids in sync with
// src/data/fc-batch01/class-01/activities.ts in the frontend.

import { CLASS02_ACTIVITIES } from './definitions/class-02.activities';
import { CLASS03_ACTIVITIES } from './definitions/class-03.activities';
import { CLASS04_ACTIVITIES } from './definitions/class-04.activities';
import { CLASS05_ACTIVITIES } from './definitions/class-05.activities';
import { kindHandler, type PluginDefinition } from './kinds';

export type FinerKey = 'F' | 'I' | 'N' | 'E' | 'R';
export const FINER_KEYS: FinerKey[] = ['F', 'I', 'N', 'E', 'R'];
export type FinerChoice = 'yes' | 'no' | 'unsure';
export const FINER_CHOICES: FinerChoice[] = ['yes', 'no', 'unsure'];

/* ---------------- Activity 1: everyone answers all items, presenter reveals */
export interface QuizItem {
  id: string;
  text: string;
  answer: string;
  why: string;
}
export interface QuizDefinition {
  kind: 'quiz';
  slug: string;
  title: string;
  defaultDurationSec: number;
  options: { id: string; label: string; hint: string }[];
  items: QuizItem[];
}

/* ---------------- Activity 2: one question at a time, Yes/No/Unsure per letter */
export interface FinerItem {
  id: string;
  question: string;
  expected: Record<FinerKey, { pass: boolean; why: string; depends?: boolean }>;
  verdict: string;
}
export interface FinerDefinition {
  kind: 'finer';
  slug: string;
  title: string;
  defaultDurationSec: number;
  items: FinerItem[];
}

/* ---------------- Activity 3: each student submits one research-goal card */
export interface GoalCardDefinition {
  kind: 'goal-card';
  slug: string;
  title: string;
  defaultDurationSec: number;
  fields: { key: string; label: string; maxLength: number }[];
}

/* ---------------- Gap matrix: each group submits an evidence-backed analysis */
export interface GapMatrixDefinition {
  kind: 'gap-matrix';
  slug: string;
  title: string;
  defaultDurationSec: number;
  /** the papers students must cite as evidence */
  papers: { id: string; label: string }[];
  /** evidence: true → the group must tick which paper(s) support the answer */
  fields: { key: string; label: string; maxLength: number; evidence?: boolean }[];
  /** instructor's answer key, sent to phones only after reveal('_key') */
  modelAnswer: { gap: string; type: string; evidence: string }[];
}

/* ---------------- Class 03 kinds */
export interface PathPollDefinition {
  kind: 'path-poll';
  slug: string;
  title: string;
  defaultDurationSec: number;
  steps: { id: string; label: string; options: { id: string; label: string }[] }[];
}

export interface SpeedQuizDefinition {
  kind: 'speed-quiz';
  slug: string;
  title: string;
  /** seconds per question */
  defaultDurationSec: number;
  items: { id: string; text: string; options: string[]; answer: number; why: string }[];
}

export interface FlawSpotDefinition {
  kind: 'flaw-spot';
  slug: string;
  title: string;
  defaultDurationSec: number;
  lines: { id: string; text: string; flaw: string | null; why: string }[];
}

export interface DesignSwapField {
  key: string;
  label: string;
  type: 'text' | 'choice' | 'multi';
  maxLength?: number;
  options?: string[];
  min?: number;
}

export interface DesignSwapDefinition {
  kind: 'design-swap';
  slug: string;
  title: string;
  defaultDurationSec: number;
  scenarios: { id: string; label: string; title: string }[];
  fields: DesignSwapField[];
  checks: { id: string; label: string }[];
}

export type ActivityDefinition =
  | QuizDefinition
  | FinerDefinition
  | GoalCardDefinition
  | GapMatrixDefinition
  | PathPollDefinition
  | SpeedQuizDefinition
  | FlawSpotDefinition
  | DesignSwapDefinition
  /** Class 04 on: plug-in kinds, see ./kinds */
  | PluginDefinition;

/** number of steps the presenter moves through with "Next" */
export function stepCount(def: ActivityDefinition): number {
  const plugin = kindHandler(def.kind);
  if (plugin) return plugin.steps?.(def) ?? 1;
  if (def.kind === 'finer' || def.kind === 'speed-quiz') return def.items.length;
  if (def.kind === 'design-swap') return 2; // 0 = design · 1 = swap & review
  return 1;
}

export const FC_BATCH01_ACTIVITIES: ActivityDefinition[] = [
  {
    kind: 'quiz',
    slug: 'fc-batch01-class01-activity1',
    title: 'Activity 01 · Search or Research?',
    defaultDurationSec: 300,
    options: [
      { id: 'search', label: 'Search', hint: 'The answer already exists — look it up' },
      { id: 'research', label: 'Research', hint: 'Unknown — needs a study to find out' },
    ],
    
  items: [
    {
      id: 'q1',
      text: 'What is the capital of Japan?',
      answer: 'search',
      why: 'This is a factual question with a fixed answer that can be found quickly from existing sources.',
    },
    {
      id: 'q2',
      text: 'Does listening to music while studying help students remember information better?',
      answer: 'research',
      why: 'This requires systematic investigation and evidence to understand whether music affects memory.',
    },
    {
      id: 'q3',
      text: 'How many days are there in a leap year?',
      answer: 'search',
      why: 'This is a straightforward factual question with a definite answer.',
    },
    {
      id: 'q4',
      text: 'Does regular exercise improve sleep quality?',
      answer: 'research',
      why: 'This requires collecting and analyzing evidence to understand the relationship between exercise and sleep.',
    },
    {
      id: 'q5',
      text: 'Who wrote Romeo and Juliet?',
      answer: 'search',
      why: 'The author is a well-established historical fact that can be found in existing sources.',
    },
    {
      id: 'q6',
      text: 'Why do some people learn a new skill faster than others?',
      answer: 'research',
      why: 'This requires investigating different factors and analyzing evidence to explain the differences.',
    },
  ],

  },
  {
    kind: 'finer',
    slug: 'fc-batch01-class01-activity2',
    title: 'Activity 02 · FINER Check',
    defaultDurationSec: 120,
    items: [
      {
        id: 'q1',
        question: 'How does AI affect the world?',
        expected: {
          F: { pass: false, why: 'Far too broad — no single study can measure every effect of AI everywhere.' },
          I: { pass: true, why: 'AI’s impact is a topic most people care about.' },
          N: { pass: false, why: 'As worded it restates a widely discussed theme instead of pointing to a gap.' },
          E: { pass: true, why: 'The question itself harms no one — ethics will depend on the method chosen.', depends: true },
          R: { pass: true, why: 'AI’s impact matters for policy, jobs and education.' },
        },
        verdict:
        'Interesting and relevant, but too broad to be feasible and not novel as stated. Narrow it: which AI, which effect, on whom, measured how?',
      },
      {
        id: 'q2',
        question:
          'Can Explainable AI improve the reliability of automated brain tumor classification from MRI?',
        expected: {
          F: {
            pass: true,
            depends: true,
            why: 'Potentially feasible, but feasibility cannot be confirmed until dataset availability, access permissions, data quality, computational resources and project scope are checked.',
          },
          I: {
            pass: true,
            why: 'Doctors need to trust AI decisions — explanations address exactly that.',
          },
          N: {
            pass: true,
            depends: true,
            why: 'Novelty cannot be established without a proper literature review to identify the existing research gap.',
          },
          E: {
            pass: true,
            depends: true,
            why: 'Ethical acceptability depends on dataset licences, data permissions, privacy requirements and applicable ethics policies.',
          },
          R: {
            pass: true,
            why: 'Reliable, explainable diagnosis support matters for patients and clinicians.',
          },
        },
        verdict:
          'Promising research question, but not yet fully validated. Feasibility requires checking the dataset and available resources. Novelty must be established through a literature review. Ethics and data-use requirements must also be verified.',
      },
      {
        id: 'q3',
        question:
          'Can students’ private chat messages, collected without their consent, predict who will fail an exam?',
        expected: {
          F: { pass: true, why: 'Technically the data could be gathered and modelled.' },
          I: { pass: true, why: 'Predicting who needs support early is an interesting goal.' },
          N: { pass: true, why: 'Using chat text for early warning is less studied than grades or attendance.', depends: true },
          E: {
            pass: false,
            why: 'Collecting private messages without informed consent violates privacy. Any redesigned study must obtain appropriate ethics approval where required, protect participants’ privacy, and ensure secure data storage and access.',
          },
          R: { pass: true, why: 'Helping struggling students early is relevant to every university.' },
        },
        verdict:
        'Fails E. Collecting private messages without informed consent is unethical. A redesigned study must include informed consent, appropriate ethics approval where required, privacy protection and secure data handling.',
      },
    ],
  },
  {
    kind: 'goal-card',
    slug: 'fc-batch01-class01-activity3',
    title: 'Activity 03 · Map Your Research Goal',
    defaultDurationSec: 600,
    fields: [
      { key: 'area', label: 'Which academic field interests you the most?', maxLength: 80 },
      { key: 'problem', label: 'What problem would you like to solve?', maxLength: 120 },
      { key: 'why', label: 'Why is this problem important?', maxLength: 140 },
      { key: 'who', label: 'Who could benefit from your research?', maxLength: 100 },
      { key: 'skills', label: 'What skills do you need to develop?', maxLength: 120 },
      { key: 'achieve', label: 'What do you want to achieve through research?', maxLength: 140 },
    ],
  },
  ...CLASS02_ACTIVITIES,
  ...CLASS03_ACTIVITIES,
  ...CLASS04_ACTIVITIES,
  ...CLASS05_ACTIVITIES,
];

export function findActivityDefinition(slug: string): ActivityDefinition | undefined {
  return FC_BATCH01_ACTIVITIES.find((d) => d.slug === slug);
}
