// src/data/fc-batch01/class-01/icebreaker.ts
//
// Content of the Class 01 ice-breaker slide. The option ids must match
// backend/src/fc-batch01/icebreaker/icebreaker.definition.ts.

import type { IcebreakerSlide } from '../types';

export const CLASS01_ICEBREAKER_SLUG = 'fc-batch01-class01-icebreaker';
export const CLASS01_JOIN_PATH = '/fc-batch01/class-01/join';

export const class01Icebreaker: IcebreakerSlide = {
  id: 'icebreaker',
  kind: 'icebreaker',
  label: 'Ice-breaker',
  slug: CLASS01_ICEBREAKER_SLUG,
  joinPath: CLASS01_JOIN_PATH,
  banner: {
    title: 'Let’s Break the Ice!',
    subtitle: 'Your Research Story Begins Here',
    line: 'Before we talk about research, let’s get to know each other!',
  },
  introduce: {
    title: 'Introduce Yourself',
    points: ['Your name', 'University and department', 'Current academic level'],
    note: '3–4 volunteers · 2–3 minutes each',
  },
  experience: {
    questionId: 'experience',
    title: 'Your Research Experience',
    prompt: 'Have you ever been involved in research?',
    options: [
      { id: 'beginner', label: 'Complete Beginner' },
      { id: 'exploring', label: 'Exploring Research' },
      { id: 'project', label: 'Working on a Project' },
      { id: 'published', label: 'Published Research' },
    ],
  },
  interest: {
    questionId: 'interest',
    title: 'What Interests You Most?',
    options: [
      { id: 'ai-ml', label: 'AI & Machine Learning' },
      { id: 'healthcare', label: 'Healthcare' },
      { id: 'engineering', label: 'Engineering' },
      { id: 'business', label: 'Business' },
      { id: 'social-science', label: 'Social Science' },
      { id: 'other', label: 'Other' },
    ],
  },
  dream: {
    questionId: 'dream',
    title: 'One Research Dream',
    prompt: 'If you could solve one real-world problem through research, what would it be?',
    closing: 'Your curiosity is the beginning of discovery!',
  },
  notes:
    'Invite 3–4 volunteers to introduce themselves (2–3 min each). Then make sure the admin panel has started responses, show the QR, and use “View response” → Next to move students through questions 02, 03 and 04.',
};
