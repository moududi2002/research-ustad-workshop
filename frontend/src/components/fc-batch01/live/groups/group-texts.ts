// src/components/fc-batch01/live/groups/group-texts.ts
//
// Words that differ between the group activities. The pages are the same.

import type { GroupKind } from '@/data/fc-batch01/live/group-types';

export interface GroupTexts {
  /** first tab and second tab of the group */
  read: string;
  write: string;
  chatHint: string;
  /** field the class votes on, and the one shown under it */
  main: string;
  mainLabel: string;
  second: string;
  secondLabel: string;
  question: string;
  more: string;
  result: string;
  none: string;
  autoSent: string;
  closeAsk: string;
  verify: string;
  verified: string;
}

const TEXTS: Record<GroupKind, GroupTexts> = {
  detective: {
    read: 'Papers',
    write: 'Our analysis',
    chatHint: 'Say hello, then share one limitation from your paper.',
    main: 'gap',
    mainLabel: 'Gap',
    second: 'topic',
    secondLabel: 'Proposed topic',
    question: 'Which gap convinced you most?',
    more: 'Read the full analysis',
    result: 'Thank you! Here is what every group found.',
    none: 'No group has submitted an analysis.',
    autoSent: 'Your analysis was sent when the time ended.',
    closeAsk: 'Close the writing and open the vote? Groups that wrote a gap are submitted as they are.',
    verify: 'Mark evidence checked',
    verified: 'Evidence checked',
  },
  designer: {
    read: 'The task',
    write: 'Our design',
    chatHint: 'Say hello, then agree on one research problem: A, B or C.',
    main: 'rq',
    mainLabel: 'Research question',
    second: 'design',
    secondLabel: 'Study design',
    question: 'Which study could you repeat most easily?',
    more: 'Read the full design',
    result: 'Thank you! Here is what every group designed.',
    none: 'No group has submitted a design.',
    autoSent: 'Your design was sent when the time ended.',
    closeAsk: 'Close the writing and open the vote? Groups that wrote a research question are submitted as they are.',
    verify: 'Mark as checked',
    verified: 'Checked',
  },
};

export const groupTexts = (kind: GroupKind | undefined) => TEXTS[kind ?? 'detective'];

/** Peer-review questions of Class 03, Activity 03. */
export const DESIGN_CHECKS = [
  'The research question is clear and answerable',
  'The study design fits the question',
  'We know who or what is studied and how it is selected',
  'We could collect the data the same way',
  'We know exactly which analysis to run',
];
