// backend/src/class/classroom-live/icebreaker/icebreaker.definition.ts
//
// Research Foundation Course — Batch 01 · live ice-breaker definitions.
// The questions live in code (not in the DB) so the slide, the student
// page and the API can never drift apart. Keep the option ids in sync
// with src/data/fc-batch01/class-01/icebreaker.ts in the frontend.

import { CLASS02_ICEBREAKER } from './definitions/class-02.icebreaker';

export type IcebreakerQuestionType = 'single' | 'text';

export interface IcebreakerQuestion {
  id: string;
  type: IcebreakerQuestionType;
  /** Shown on the student's phone */
  prompt: string;
  /** Short label used on the slide / admin panel */
  label: string;
  /** How the presenter view visualises the answers */
  visual: 'boxes' | 'bars' | 'cloud';
  options?: { id: string; label: string }[];
  maxLength?: number;
}

export interface IcebreakerDefinition {
  slug: string;
  title: string;
  defaultDurationSec: number;
  questions: IcebreakerQuestion[];
}

export const FC_BATCH01_ICEBREAKERS: IcebreakerDefinition[] = [
  {
    slug: 'fc-batch01-class01-icebreaker',
    title: 'Class 01 · Let’s Break the Ice!',
    defaultDurationSec: 60,
    questions: [
      {
        id: 'experience',
        type: 'single',
        label: 'Your Research Experience',
        prompt: 'Have you ever been involved in research?',
        visual: 'boxes',
        options: [
          { id: 'beginner', label: 'Complete Beginner' },
          { id: 'exploring', label: 'Exploring Research' },
          { id: 'project', label: 'Working on a Project' },
          { id: 'published', label: 'Published Research' },
        ],
      },
      {
        id: 'interest',
        type: 'single',
        label: 'What Interests You Most?',
        prompt: 'Which research area interests you the most?',
        visual: 'bars',
        options: [
          { id: 'ai-ml', label: 'AI & Machine Learning' },
          { id: 'healthcare', label: 'Healthcare' },
          { id: 'engineering', label: 'Engineering' },
          { id: 'business', label: 'Business' },
          { id: 'social-science', label: 'Social Science' },
          { id: 'other', label: 'Other' },
        ],
      },
      {
        id: 'dream',
        type: 'text',
        label: 'One Research Dream',
        prompt: 'What problem would you like to solve through research?',
        visual: 'cloud',
        maxLength: 140,
      },
    ],
  },
  CLASS02_ICEBREAKER,
];

export function findIcebreakerDefinition(
  slug: string,
): IcebreakerDefinition | undefined {
  return FC_BATCH01_ICEBREAKERS.find((d) => d.slug === slug);
}
