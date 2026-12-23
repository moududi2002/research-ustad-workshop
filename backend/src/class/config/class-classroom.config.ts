// backend/src/class/config/class-classroom.config.ts
//
// Courses shown under "Classroom" in the LMS. Each course has its slide
// pages in the frontend (for example /fc-batch01) and is tied to the LMS
// batch of its program. Its classes are the batch's sessions in routine
// order (module order, then session order): 1st session = class-01, ...
// (or the slugs listed in `classSlugs`).

export interface ClassroomCourseConfig {
  key: string;
  title: string;
  subtitle: string;
  href: string;
  programKey: string;
  batchCodeEnv: string;
  classCount: number;
  /** Course and batch names for the Classroom Management selector. */
  course: string;
  batch: string;
  /** Slide page slug of each class (default: class-01, class-02, …). */
  classSlugs?: readonly string[];
  /** Class labels (default: Class 01, Class 02, …). */
  classLabels?: readonly string[];
  /** Live ice-breakers / activities run on the old classroom-backend. */
  legacyLive?: boolean;
  /** Slides have deck settings in Classroom Management. */
  deckSettings?: boolean;
}

export const CLASSROOM_COURSES: readonly ClassroomCourseConfig[] = [
  {
    key: 'fc-batch01',
    title: 'Research Foundation Course 2026',
    subtitle: 'Batch 01 · 5 live classes',
    href: '/fc-batch01',
    // Batch linked to this program (class-programs.config.ts). If several
    // batches use it, the oldest one is Batch 01 — or set the batch code in
    // CLASSROOM_FC_BATCH01_BATCH_CODE.
    programKey: 'rfc-2026',
    batchCodeEnv: 'CLASSROOM_FC_BATCH01_BATCH_CODE',
    classCount: 5,
    course: 'Research Foundation Course-2026',
    batch: 'Batch-01',
    legacyLive: true,
  },
  {
    key: 'rfc-2026-batch-02',
    title: 'Research Foundation Course 2026',
    subtitle: 'Batch 02 · 5 live classes (Class 01 in two parts)',
    href: '/classroom/rfc-2026/batch-02',
    // Batch linked to the Batch-02 program; or set the batch code in
    // CLASSROOM_RFC2026_B02_BATCH_CODE.
    programKey: 'rfc-2026-b02',
    batchCodeEnv: 'CLASSROOM_RFC2026_B02_BATCH_CODE',
    classCount: 6,
    course: 'Research Foundation Course-2026',
    batch: 'Batch-02',
    classSlugs: ['class-01-part-1', 'class-01-part-2', 'class-02', 'class-03', 'class-04', 'class-05'],
    classLabels: ['Class 01 · Part 1', 'Class 01 · Part 2', 'Class 02', 'Class 03', 'Class 04', 'Class 05'],
  },
  {
    key: 'usa-undergrad-workshop',
    title: 'Undergraduate Study in the USA',
    subtitle: 'Workshop · 1 live session',
    href: '/classroom/undergraduate-usa/workshop',
    // Batch linked to the Workshop-02 program; or set the batch code in
    // CLASSROOM_USA_UNDERGRAD_BATCH_CODE.
    programKey: 'workshop-02',
    batchCodeEnv: 'CLASSROOM_USA_UNDERGRAD_BATCH_CODE',
    classCount: 1,
    course: 'Undergraduate Study in the USA',
    batch: 'Workshop',
    classLabels: ['Live session'],
    deckSettings: true,
  },
];

export type ClassroomCourseKey = string;

// A class counts as finished this long after it starts. A longer duration in
// the routine extends it; status "completed" in the routine ends it at once.
export const CLASSROOM_CLASS_MINUTES = 180;

// On the class day the teacher's and admins' login is kept alive until the
// class ends plus this margin (other days: the normal 8-hour login).
export const CLASSROOM_LOGIN_MARGIN_MINUTES = 30;
