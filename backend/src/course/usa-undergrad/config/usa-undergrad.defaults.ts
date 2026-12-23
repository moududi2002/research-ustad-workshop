// backend/src/course/usa-undergrad/config/usa-undergrad.defaults.ts
//
// Workshop-02: Undergraduate Study in the USA. One live session, its own
// registrations, coupons and serial numbers (RU-WS02-0001, ...).
// These values are written only once, when the settings document does not
// exist yet. After that the LMS Batch Management page is the place to edit them.

import { UsaUndergradSettings } from '../types/usa-undergrad-settings.interface';

export const USA_UNDERGRAD_COURSE_ID = 'undergraduate-study-usa-workshop-02';

// Public page of this workshop (no leading slash).
export const USA_UNDERGRAD_COURSE_SLUG = 'undergraduate-study-usa';

export const USA_UNDERGRAD_DEFAULTS: UsaUndergradSettings = {
  courseId: USA_UNDERGRAD_COURSE_ID,

  courseName: 'Undergraduate Study in the USA',

  batchName: 'Workshop-02',

  // Closed until an admin sets the dates in Batch Management and turns it on.
  registrationEnabled: false,

  earlyBirdFee: 149,

  regularFee: 299,

  currency: 'BDT',

  // No dates yet: the pages say "To be announced".
  registrationOpensAt: null,

  earlyBirdEndsAt: null,

  registrationClosesAt: null,

  courseStartAt: null,

  timezone: 'Asia/Dhaka',

  createdAt: new Date(),

  updatedAt: new Date(),
};
