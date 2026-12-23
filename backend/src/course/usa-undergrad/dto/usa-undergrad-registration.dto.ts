// backend/src/course/usa-undergrad/dto/usa-undergrad-registration.dto.ts
//
// The options here must match frontend/src/data/usaUndergradRegistration.ts.

import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export const USA_ACADEMIC_STATUSES = [
  'HSC 2026 Candidate',
  'HSC 2027 Candidate',
  'HSC Passed / Gap Year',
  'A Level / IB Student',
  'Diploma Student',
  'Undergraduate Student (Credit Transfer)',
  'Parent / Guardian',
  'Other',
];

export const USA_STUDY_GROUPS = [
  'Science',
  'Business Studies',
  'Humanities',
  'Other',
];

export const USA_TARGET_INTAKES = [
  'Fall 2027',
  'Spring 2028',
  'Fall 2028',
  'Later than Fall 2028',
  'Not decided yet',
];

export const USA_TEST_STATUSES = [
  'Not started',
  'Preparing',
  'Exam booked',
  'Already taken',
];

export class UsaUndergradRegistrationDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  fullName: string;

  @IsEmail()
  @IsNotEmpty()
  @MaxLength(254)
  email: string;

  @IsString()
  @Matches(/^\+?\d[\d\s-]{8,18}$/, {
    message: 'Enter a valid WhatsApp number',
  })
  whatsapp: string;

  @IsString()
  @IsIn(USA_ACADEMIC_STATUSES)
  academicStatus: string;

  // College, school or university (same field name as the other batches, so
  // the LMS profile and the admin list read it without changes).
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(150)
  universityName: string;

  // Study group: Science, Business Studies, ...
  @IsString()
  @IsIn(USA_STUDY_GROUPS)
  department: string;

  @IsString()
  @IsIn(USA_TARGET_INTAKES)
  targetIntake: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  intendedMajor?: string;

  // IELTS / TOEFL / Duolingo
  @IsString()
  @IsIn(USA_TEST_STATUSES)
  englishTestStatus: string;

  @IsString()
  @IsIn([...USA_TEST_STATUSES, 'Not planning to take it'])
  satStatus: string;

  // For the 30-minute Q&A.
  @IsString()
  @IsOptional()
  @MaxLength(500)
  question?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  registrationSource: string;

  @IsBoolean()
  @IsNotEmpty()
  consent: boolean;
}
