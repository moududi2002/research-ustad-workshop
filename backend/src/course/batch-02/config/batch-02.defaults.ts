// backend/src/course/batch-02/config/batch-02.defaults.ts
//
// Research Foundation Course-2026, Batch-02. Same course as Batch-01, its
// own registrations, coupons and serial numbers (RU-RFC02-0001, ...).
// These values are written only once, when the settings document does not
// exist yet. After that the LMS Batch Management page is the place to edit them.

export const BATCH_02_COURSE_ID =
  'research-foundation-2026-batch-02';

// Public page of this batch (no leading slash).
export const BATCH_02_COURSE_SLUG =
  'research-foundation-course-2026/batch-02';

export const BATCH_02_DEFAULTS = {
  courseId: BATCH_02_COURSE_ID,

  courseName: 'Research Foundation Course-2026',

  batchName: 'Batch-02',

  registrationEnabled: true,

  earlyBirdFee: 499,

  regularFee: 999,

  currency: 'BDT',

  // Bangladesh time (UTC+06:00).
  registrationOpensAt: new Date(
    '2026-12-25T00:00:00+06:00',
  ),

  earlyBirdEndsAt: new Date(
    '2027-01-10T23:59:59+06:00',
  ),

  registrationClosesAt: new Date(
    '2027-01-15T23:59:59+06:00',
  ),

  // Class-01 (Part 1), Saturday 8:00 PM.
  courseStartAt: new Date(
    '2027-01-16T20:00:00+06:00',
  ),

  timezone: 'Asia/Dhaka',

  createdAt: new Date(),

  updatedAt: new Date(),
};
