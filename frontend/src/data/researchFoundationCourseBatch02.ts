// frontend/src/data/researchFoundationCourseBatch02.ts
//
// Research Foundation Course-2026, Batch-02. Same classes, topics and
// speakers as Batch-01 (taken from researchFoundationCourse.ts); only the
// dates are new, and Class-01 is split into two parts:
//   Part 1 (Saturday): from the start up to Activity 2 (FINER Check)
//   Part 2 (Tuesday):  from "Research Workflow" to the end

import {
  COURSE,
  COURSE_AWARDS,
  COURSE_SESSIONS,
  LEARNING_OUTCOMES,
  type CourseSession,
  type SessionDate,
} from './researchFoundationCourse';

export const BATCH02_BASE_PATH = '/research-foundation-course-2026/batch-02';

// Backend API of this batch (nginx sends /api/* to the NestJS backend).
export const BATCH02_API = '/api/course/batch-02';

export const BATCH02_COURSE = {
  ...COURSE,
  batch: 'Batch-02',
} as const;

export const BATCH02_FACTS = [
  { label: 'Total Sessions', value: '05', note: 'Live classes (Class-01 in 2 parts)' },
  { label: 'Session Pattern', value: '01 / week', note: 'Saturdays · Class-01 Part 2 on Tuesday' },
  { label: 'Duration', value: '1.30–2.00 H', note: 'Per session' },
  { label: 'Medium', value: 'Zoom', note: 'Live + WhatsApp Group' },
  { label: 'Session Time', value: '8:00 PM', note: 'BST (UTC+6)' },
  { label: 'Course Fee', value: '৳499', note: 'Early Bird · Regular ৳999' },
] as const;

export { COURSE_AWARDS as BATCH02_AWARDS, LEARNING_OUTCOMES as BATCH02_OUTCOMES };

const base = (number: number): CourseSession => {
  const session = COURSE_SESSIONS.find((s) => s.number === number);

  if (!session) throw new Error(`Session ${number} is missing`);

  return session;
};

const on = (day: string, month: string, weekday: string): SessionDate => ({ day, month, weekday });

const class01 = base(1);

// Class-01 topics: the first four are Part 1, the rest (from the workflow) Part 2.
const PART_2_FROM = class01.topics.findIndex((t) => t.toLowerCase().includes('workflow'));

export const BATCH02_SESSIONS: CourseSession[] = [
  {
    ...class01,
    part: 1,
    date: on('16', 'JAN', 'Saturday'),
    title: 'Research Mindset: Understanding Research and Research Quality',
    tag: 'Research Overview',
    topics: [
      ...class01.topics.slice(0, PART_2_FROM),
      'Is Your Question Worth Answering? The FINER Criteria',
    ],
    activity: 'Search or Research? and the FINER Check',
  },
  {
    ...class01,
    part: 2,
    date: on('19', 'JAN', 'Tuesday'),
    title: 'The Complete Research Journey: Workflow, Ethics and Your Roadmap',
    tag: 'Research Overview',
    topics: class01.topics.slice(PART_2_FROM),
    activity: class01.activity,
  },
  { ...base(2), date: on('23', 'JAN', 'Saturday') },
  { ...base(3), date: on('30', 'JAN', 'Saturday') },
  { ...base(4), date: on('06', 'FEB', 'Saturday') },
  { ...base(5), date: on('13', 'FEB', 'Saturday') },
];
