// backend/src/class/config/class-programs.config.ts
//
// The programs people can register for on the Research Ustad site. A batch
// can be linked to one of them; everyone registered for that program is then
// added to the batch automatically.
//
// To add a program later: add it here and teach ClassProgramSourcesService
// where its registrations are stored. "page" is its address on this site
// (no leading slash); the main website links to it.

export const PROGRAMS = [
  {
    key: 'workshop-01',
    // Shown in the admin dropdown and in the student portal.
    title: process.env.CERT_WORKSHOP_NAME || 'Research to Higher Study Workshop',
    shortTitle: 'Workshop-01',
    kind: 'workshop',
    page: 'workshop-01',
  },
  {
    key: 'rfc-2026',
    title: 'Research Foundation Course-2026',
    shortTitle: 'Batch-01',
    kind: 'course',
    page: 'research-foundation-course-2026',
  },
  {
    key: 'rfc-2026-b02',
    title: 'Research Foundation Course-2026',
    shortTitle: 'Batch-02',
    kind: 'course',
    page: 'research-foundation-course-2026/batch-02',
  },
  {
    key: 'workshop-02',
    title: 'Undergraduate Study in the USA',
    shortTitle: 'Workshop-02',
    kind: 'workshop',
    page: 'undergraduate-study-usa',
  },
] as const;

export type ProgramKey = (typeof PROGRAMS)[number]['key'];

export const PROGRAM_KEYS: string[] = PROGRAMS.map((p) => p.key);

export function programOf(key: string) {
  return PROGRAMS.find((p) => p.key === key);
}

// Everyone gets an ID like RU-2412-0001 (fixed prefix, running serial).
export const STUDENT_ID_PREFIX = 'RU-2412';