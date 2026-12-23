// backend/src/class/classroom-live/activities/definitions/usa-undergrad.activities.ts
//
// Workshop "Undergraduate Study in the USA": the four live activities of
// the session. Slugs and option ids are used by the frontend in
// src/data/usa-undergrad/activities.ts.

import type { ActivityDefinition } from '../activities.definition';

export const USA_UNDERGRAD_PREFIX = 'usa-ug-';

export const USA_UNDERGRAD_ACTIVITIES: ActivityDefinition[] = [
  {
    kind: 'survey',
    slug: 'usa-ug-start',
    title: 'Activity 01 · Your starting point',
    defaultDurationSec: 90,
    questions: [
      {
        id: 'where',
        label: 'Where are you right now?',
        options: [
          { id: 'a', label: 'I’m just exploring the possibility of studying in the USA.' },
          { id: 'b', label: 'I’m researching universities and admission requirements.' },
          { id: 'c', label: 'I’m looking for scholarships and financial aid.' },
          { id: 'd', label: 'I’m preparing my application.' },
          { id: 'e', label: 'I’ve already received an admission offer.' },
        ],
      },
    ],
  },
  {
    kind: 'survey',
    slug: 'usa-ug-profile',
    title: 'Activity 02 · Build your student profile',
    defaultDurationSec: 180,
    questions: [
      {
        id: 'major',
        label: 'What is your intended major?',
        options: [
          { id: 'cs', label: 'Computer Science' },
          { id: 'eng', label: 'Engineering' },
          { id: 'biz', label: 'Business' },
          { id: 'eco', label: 'Economics' },
          { id: 'bio', label: 'Biology' },
          { id: 'psy', label: 'Psychology' },
          { id: 'other', label: 'Something else' },
          { id: 'unsure', label: 'Not decided yet' },
        ],
      },
      {
        id: 'level',
        label: 'What is your current academic qualification?',
        options: [
          { id: 'ssc', label: 'SSC or equivalent' },
          { id: 'hsc', label: 'Studying in HSC / A Level' },
          { id: 'done', label: 'HSC / A Level completed' },
          { id: 'uni', label: 'Already at a university' },
        ],
      },
      {
        id: 'english',
        label: 'Have you taken an English proficiency test?',
        options: [
          { id: 'yes', label: 'Yes, I have a score' },
          { id: 'soon', label: 'Preparing for it' },
          { id: 'no', label: 'Not yet' },
        ],
      },
      {
        id: 'budget',
        label: 'What is your approximate annual budget?',
        options: [
          { id: 'b1', label: 'Under $5,000' },
          { id: 'b2', label: '$5,000 to $15,000' },
          { id: 'b3', label: '$15,000 to $30,000' },
          { id: 'b4', label: 'Over $30,000' },
          { id: 'b0', label: 'I need to ask my family' },
        ],
      },
      {
        id: 'aid',
        label: 'Which financial aid are you looking for?',
        options: [
          { id: 'merit', label: 'Merit-based' },
          { id: 'need', label: 'Need-based' },
          { id: 'both', label: 'Both' },
          { id: 'unsure', label: 'Not sure yet' },
        ],
      },
    ],
  },
  {
    kind: 'card-wall',
    slug: 'usa-ug-actions',
    title: 'Activity 03 · Your next 3 actions',
    defaultDurationSec: 180,
    prompt: 'My next 3 actions',
    maxCards: 1,
    votes: false,
    fields: [
      { id: 'research', label: 'One thing I need to research', max: 90, placeholder: 'e.g. IELTS score for my major' },
      { id: 'document', label: 'One document I need to prepare', max: 90, placeholder: 'e.g. my HSC transcript' },
      { id: 'explore', label: 'One university or scholarship I want to explore', max: 90, placeholder: 'e.g. a need-based aid page' },
    ],
  },
  {
    kind: 'card-wall',
    slug: 'usa-ug-questions',
    title: 'Final Q&A · Questions from students',
    defaultDurationSec: 900,
    prompt: 'What would you like to know about studying in the USA?',
    maxCards: 3,
    votes: true,
    fields: [{ id: 'question', label: 'Your question', max: 180, placeholder: 'Write one question' }],
  },
];
