// frontend/src/data/usaUndergradRegistration.ts
//
// Registration form options of the Undergraduate Study in the USA workshop.
// The options must match the backend:
// backend/src/course/usa-undergrad/dto/usa-undergrad-registration.dto.ts

// nginx sends /api/* to the NestJS backend.
export const USA_API = '/api/course/usa-undergrad';

export const USA_STATUSES = [
  'HSC 2026 Candidate',
  'HSC 2027 Candidate',
  'HSC Passed / Gap Year',
  'A Level / IB Student',
  'Diploma Student',
  'Undergraduate Student (Credit Transfer)',
  'Parent / Guardian',
  'Other',
];

export const USA_GROUPS = ['Science', 'Business Studies', 'Humanities', 'Other'];

export const USA_INTAKES = [
  'Fall 2027',
  'Spring 2028',
  'Fall 2028',
  'Later than Fall 2028',
  'Not decided yet',
];

const TEST_STATUSES = ['Not started', 'Preparing', 'Exam booked', 'Already taken'];

export const USA_ENGLISH_STATUSES = TEST_STATUSES;
export const USA_SAT_STATUSES = [...TEST_STATUSES, 'Not planning to take it'];

export const USA_SOURCES = [
  'Research Ustad Facebook Page',
  'Research Ustad Facebook Group',
  'LinkedIn',
  'WhatsApp Group',
  'Friend or Family',
  'College or University Group',
  'Teacher or Mentor',
  'Research Ustad Team Member',
  'Other',
];
