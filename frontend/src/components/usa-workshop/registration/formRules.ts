// frontend/src/components/usa-workshop/registration/formRules.ts
//
// What the registration form collects, which section each answer belongs to,
// and when an answer is good enough to continue. The limits match the backend:
// backend/src/course/usa-undergrad/dto/usa-undergrad-registration.dto.ts

export type RegistrationForm = {
  fullName: string;
  email: string;
  whatsapp: string;
  academicStatus: string;
  universityName: string;
  department: string;
  targetIntake: string;
  intendedMajor: string;
  englishTestStatus: string;
  satStatus: string;
  question: string;
  registrationSource: string;
  consent: boolean;
};

export type FormKey = keyof RegistrationForm;

export const EMPTY_FORM: RegistrationForm = {
  fullName: '',
  email: '',
  whatsapp: '',
  academicStatus: '',
  universityName: '',
  department: '',
  targetIntake: '',
  intendedMajor: '',
  englishTestStatus: '',
  satStatus: '',
  question: '',
  registrationSource: '',
  consent: false,
};

/** Required answers of each section, in the order they appear on screen. */
export const SECTION_KEYS: FormKey[][] = [
  ['fullName', 'email', 'whatsapp'],
  ['academicStatus', 'department', 'universityName'],
  ['targetIntake', 'englishTestStatus', 'satStatus'],
  ['registrationSource', 'consent'],
];

function whatsappError(value: string) {
  const digits = value.replace(/\D/g, '');
  const local = digits.startsWith('880') ? digits.slice(2) : digits;

  // The confirmation SMS goes to this number, so a Bangladeshi number must be complete.
  if (local.startsWith('01')) {
    if (local.length !== 11) return `A Bangladeshi number has 11 digits. This one has ${local.length}.`;
    if (!/^01[3-9]/.test(local)) return 'Check the first digits, for example 017 or 018.';
  }

  return /^\+?\d[\d\s-]{8,18}$/.test(value.trim())
    ? null
    : 'Enter a number we can reach, for example 01712345678.';
}

/** The problem with one answer, or null when it is fine. */
export function errorOf(key: FormKey, form: RegistrationForm): string | null {
  switch (key) {
    case 'fullName':
      return form.fullName.trim().length >= 3 ? null : 'Enter your full name.';
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())
        ? null
        : 'Enter a complete email address, for example you@example.com.';
    case 'whatsapp':
      return whatsappError(form.whatsapp);
    case 'universityName':
      return form.universityName.trim().length >= 2 ? null : 'Enter the name of the institution.';
    case 'consent':
      return form.consent ? null : 'Please confirm this before you continue.';
    case 'intendedMajor':
    case 'question':
      return null;
    default:
      return form[key] ? null : 'Choose one option.';
  }
}

const DOMAIN_FIXES: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmil.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'hotmial.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'outlook.con': 'outlook.com',
};

/** A corrected address when the domain is a common typing mistake. */
export function suggestEmail(email: string): string | null {
  const [name, domain] = email.trim().split('@');
  const fixed = DOMAIN_FIXES[(domain || '').toLowerCase()];
  return name && fixed ? `${name}@${fixed}` : null;
}

/** What the chosen intake means on the calendar. */
export function intakeNote(intake: string): string {
  const [term, year] = intake.split(' ');
  if (term === 'Fall') return `${intake} classes usually begin in August or September ${year}.`;
  if (term === 'Spring') return `${intake} classes usually begin in January ${year}.`;
  if (term === 'Later') return 'You have time to build a strong profile first.';
  if (term === 'Not') return 'That is fine. The workshop compares the intakes.';
  return '';
}
