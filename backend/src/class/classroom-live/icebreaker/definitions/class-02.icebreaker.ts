// backend/src/class/classroom-live/icebreaker/definitions/class-02.icebreaker.ts
//
// Class 02 · "What's Your Research Interest?" (Think – Share – Connect).
// Keep ids in sync with src/data/fc-batch01/class-02/icebreaker.ts.

import type { IcebreakerDefinition } from '../icebreaker.definition';

export const CLASS02_ICEBREAKER: IcebreakerDefinition = {
  slug: 'fc-batch01-class02-icebreaker',
  title: 'Class 02 · What’s Your Research Interest?',
  defaultDurationSec: 60,
  questions: [
    {
      id: 'field',
      type: 'single',
      label: 'Your Field of Interest',
      prompt: 'Which field or subject are you most interested in?',
      visual: 'bars',
      options: [
        { id: 'cs-ai', label: 'Computer Science & AI' },
        { id: 'health', label: 'Healthcare & Life Sciences' },
        { id: 'business', label: 'Business & Economics' },
        { id: 'engineering', label: 'Engineering & Energy' },
        { id: 'social', label: 'Social Science & Education' },
        { id: 'other', label: 'Other' },
      ],
    },
    {
      id: 'problem',
      type: 'text',
      label: 'One Problem to Solve',
      prompt: 'Complete the sentence: “If I could solve one problem through research, I would focus on …”',
      visual: 'cloud',
      maxLength: 140,
    },
    {
      id: 'papers',
      type: 'single',
      label: 'Your Paper Experience',
      prompt: 'Have you ever searched for or read a research paper?',
      visual: 'boxes',
      options: [
        { id: 'never', label: 'Never' },
        { id: 'searched', label: 'Searched, never read one fully' },
        { id: 'few', label: 'Read a few papers' },
        { id: 'regular', label: 'Read papers regularly' },
      ],
    },
    {
      id: 'challenge',
      type: 'single',
      label: 'Your Biggest Challenge',
      prompt: 'What is your biggest challenge in choosing a research topic?',
      visual: 'bars',
      options: [
        { id: 'broad', label: 'My ideas are too broad' },
        { id: 'gap', label: 'Can’t tell what is new (the gap)' },
        { id: 'papers', label: 'Finding & reading papers' },
        { id: 'data', label: 'Data or resources' },
        { id: 'guidance', label: 'Lack of guidance' },
        { id: 'start', label: 'Don’t know where to start' },
      ],
    },
  ],
};
