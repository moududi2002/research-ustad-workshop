// backend/src/class/config/class-classroom.config.ts
//
// Courses shown under "Classroom" in the LMS. Each course has its slide
// pages in the frontend (for example /fc-batch01) and is tied to the LMS
// batch of its program. Its classes are the batch's sessions in routine
// order (module order, then session order): 1st session = class-01, ...

export const CLASSROOM_COURSES = [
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
  },
] as const;

export type ClassroomCourseKey = (typeof CLASSROOM_COURSES)[number]['key'];

// A class counts as finished this long after it starts. A longer duration in
// the routine extends it; status "completed" in the routine ends it at once.
export const CLASSROOM_CLASS_MINUTES = 180;

// On the class day the teacher's and admins' login is kept alive until the
// class ends plus this margin (other days: the normal 8-hour login).
export const CLASSROOM_LOGIN_MARGIN_MINUTES = 30;
