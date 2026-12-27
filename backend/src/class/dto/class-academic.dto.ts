// backend/src/class/dto/class-academic.dto.ts

import { CLIENT_PROCTOR_TYPES } from '../utils/class-proctor-helpers';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsMongoId,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

/* ------------------------------------------------------------- course */

export class CreateCourseDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  summary?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsIn(['draft', 'published', 'archived'])
  status?: 'draft' | 'published' | 'archived';
}

export class UpdateCourseDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  summary?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsIn(['draft', 'published', 'archived'])
  status?: 'draft' | 'published' | 'archived';
}

/* -------------------------------------------------------------- batch */

export class CreateBatchDto {
  @IsMongoId()
  courseId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsString()
  @Matches(/^[A-Za-z0-9][A-Za-z0-9\-_]{1,29}$/, {
    message: 'Code: 2-30 letters, numbers, - or _',
  })
  code!: string;

  @IsOptional()
  @IsIn(['upcoming', 'running', 'completed'])
  status?: 'upcoming' | 'running' | 'completed';

  @IsOptional()
  @IsDateString()
  startDate?: string | null;

  @IsOptional()
  @IsDateString()
  endDate?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  capacity?: number;

  @IsOptional()
  @IsBoolean()
  autoEnroll?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsMongoId({ each: true })
  teacherIds?: string[];
}

export class UpdateBatchDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9][A-Za-z0-9\-_]{1,29}$/, {
    message: 'Code: 2-30 letters, numbers, - or _',
  })
  code?: string;

  @IsOptional()
  @IsIn(['upcoming', 'running', 'completed'])
  status?: 'upcoming' | 'running' | 'completed';

  @IsOptional()
  @IsDateString()
  startDate?: string | null;

  @IsOptional()
  @IsDateString()
  endDate?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  capacity?: number;

  @IsOptional()
  @IsBoolean()
  autoEnroll?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsMongoId({ each: true })
  teacherIds?: string[];
}

/* ------------------------------------------------------------- module */

export class CreateModuleDto {
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  summary?: string;
}

export class UpdateModuleDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  summary?: string;
}

export class ReorderDto {
  // All ids in the new order.
  @IsArray()
  @ArrayMaxSize(500)
  @IsMongoId({ each: true })
  ids!: string[];
}

/* ------------------------------------------------------------ session */

export class CreateSessionDto {
  @IsMongoId()
  moduleId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  summary?: string;

  @IsOptional()
  @IsDateString()
  startsAt?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(10)
  @Max(600)
  durationMinutes?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsMongoId({ each: true })
  teacherIds?: string[];
}

export class UpdateSessionDto {
  @IsOptional()
  @IsMongoId()
  moduleId?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  summary?: string;

  @IsOptional()
  @IsDateString()
  startsAt?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(10)
  @Max(600)
  durationMinutes?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsMongoId({ each: true })
  teacherIds?: string[];

  @IsOptional()
  @IsIn(['scheduled', 'completed', 'cancelled'])
  status?: 'scheduled' | 'completed' | 'cancelled';
}

/* --------------------------------------------------------- enrollment */

export class EnrollStudentsDto {
  @IsMongoId()
  batchId!: string;

  @IsArray()
  @ArrayMaxSize(200)
  @IsMongoId({ each: true })
  userIds!: string[];
}

export class UpdateEnrollmentDto {
  @IsIn(['active', 'suspended', 'completed', 'dropped'])
  status!: 'active' | 'suspended' | 'completed' | 'dropped';
}

/* ----------------------------------------------------------- routine */

export class UpdateSessionScheduleDto {
  @IsOptional()
  @IsDateString()
  startsAt?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(10)
  @Max(600)
  durationMinutes?: number;

  // null / '' clears the link.
  @IsOptional()
  @IsString()
  @MaxLength(500)
  meetingUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  meetingPasscode?: string | null;

  @IsOptional()
  @IsIn(['scheduled', 'completed', 'cancelled'])
  status?: 'scheduled' | 'completed' | 'cancelled';
}

/* ----------------------------------------------------------- resources */

export class CreateResourceDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsIn(['youtube', 'link', 'note', 'file'])
  type!: 'youtube' | 'link' | 'note' | 'file';

  // youtube: a YouTube link or video id. link: an https link.
  @IsOptional()
  @IsString()
  @MaxLength(500)
  url?: string;

  // note: plain text.
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  body?: string;

  // file: id of a file uploaded with purpose "resource".
  @IsOptional()
  @IsMongoId()
  fileId?: string;

  // Admin only: a .md / .pdf note for the teachers of the class (purpose
  // "resource_instruction"). null removes it.
  @IsOptional()
  @IsMongoId()
  instructionFileId?: string | null;

  @IsOptional()
  @IsMongoId()
  sessionId?: string | null;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';

  // Published only: who can see it. Ignored while the resource is a draft.
  @IsOptional()
  @IsIn(['all', 'students', 'teachers'])
  audience?: 'all' | 'students' | 'teachers';

  // Admin / Super Admin: the class presentation for the teachers of the class.
  @IsOptional()
  @IsBoolean()
  isPresentation?: boolean;

  @IsOptional()
  @IsDateString()
  releaseAt?: string | null;
}

// Admin / Super Admin: a video that will be uploaded to Mux.
export class CreateMuxUploadDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsMongoId()
  sessionId?: string | null;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';

  // Published only: who can see it. Ignored while the resource is a draft.
  @IsOptional()
  @IsIn(['all', 'students', 'teachers'])
  audience?: 'all' | 'students' | 'teachers';

  @IsOptional()
  @IsDateString()
  releaseAt?: string | null;
}

export class UpdateResourceDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  url?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  body?: string;

  // file: replace the file (id of a file uploaded with purpose "resource").
  @IsOptional()
  @IsMongoId()
  fileId?: string;

  // Admin only: a .md / .pdf note for the teachers of the class (purpose
  // "resource_instruction"). null removes it.
  @IsOptional()
  @IsMongoId()
  instructionFileId?: string | null;

  @IsOptional()
  @IsMongoId()
  sessionId?: string | null;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';

  // Published only: who can see it. Ignored while the resource is a draft.
  @IsOptional()
  @IsIn(['all', 'students', 'teachers'])
  audience?: 'all' | 'students' | 'teachers';

  // Admin / Super Admin: the class presentation for the teachers of the class.
  @IsOptional()
  @IsBoolean()
  isPresentation?: boolean;

  @IsOptional()
  @IsDateString()
  releaseAt?: string | null;
}

/* ------------------------------------------------------------- exams */

export const EXAM_QUESTION_TYPES = [
  'single',
  'multiple',
  'truefalse',
  'short',
  'long',
  'code',
  'file',
] as const;

const hasOptions = (o: { type?: string }) =>
  !o.type || ['single', 'multiple'].includes(o.type);

export class ExamQuestionDto {
  // Keep the id of an existing question so saved answers still match.
  @IsOptional()
  @IsString()
  @Matches(/^[a-f0-9]{8}$/)
  id?: string;

  // Missing = single choice (older exams).
  @IsOptional()
  @IsIn(EXAM_QUESTION_TYPES as unknown as string[])
  type?: (typeof EXAM_QUESTION_TYPES)[number];

  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  text!: string;

  @IsOptional()
  @ValidateIf((o) => o.imageUrl !== '')
  @IsUrl(
    { protocols: ['https'], require_protocol: true },
    { message: 'The image link must start with https://' },
  )
  @MaxLength(500)
  imageUrl?: string;

  // An uploaded picture (purpose "exam_question_image").
  @IsOptional()
  @IsMongoId()
  imageFileId?: string;

  // Only single and multiple choice questions carry options.
  @ValidateIf(hasOptions)
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(200, { each: true })
  options?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(5)
  correctIndex?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(5, { each: true })
  correctIndexes?: number[];

  @IsOptional()
  @IsBoolean()
  partialCredit?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  acceptedAnswers?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(30)
  language?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  explanation?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  marks!: number;
}

export class CreateExamDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(300)
  durationMinutes!: number;

  @IsOptional()
  @IsDateString()
  startsAt?: string | null;

  @IsOptional()
  @IsDateString()
  endsAt?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  passMarks?: number;

  @IsOptional()
  @IsBoolean()
  showAnswers?: boolean;

  // Part of a question's marks taken off for a wrong answer.
  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 0.25, 0.33, 0.5, 1])
  negativeMarking?: number;

  @IsOptional()
  @IsBoolean()
  shuffleQuestions?: boolean;

  @IsOptional()
  @IsBoolean()
  shuffleOptions?: boolean;

  // 0 / missing = every student gets every question.
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  questionPoolSize?: number;

  // Record tab switches, copy and paste during the exam.
  @IsOptional()
  @IsBoolean()
  monitor?: boolean;

  // Submit automatically after this many times away (0 = only record).
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  violationLimit?: number;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ExamQuestionDto)
  questions?: ExamQuestionDto[];
}

export class UpdateExamDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(300)
  durationMinutes?: number;

  @IsOptional()
  @IsDateString()
  startsAt?: string | null;

  @IsOptional()
  @IsDateString()
  endsAt?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  passMarks?: number;

  @IsOptional()
  @IsBoolean()
  showAnswers?: boolean;

  // Part of a question's marks taken off for a wrong answer.
  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 0.25, 0.33, 0.5, 1])
  negativeMarking?: number;

  @IsOptional()
  @IsBoolean()
  shuffleQuestions?: boolean;

  @IsOptional()
  @IsBoolean()
  shuffleOptions?: boolean;

  // 0 / missing = every student gets every question.
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  questionPoolSize?: number;

  // Record tab switches, copy and paste during the exam.
  @IsOptional()
  @IsBoolean()
  monitor?: boolean;

  // Submit automatically after this many times away (0 = only record).
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  violationLimit?: number;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ExamQuestionDto)
  questions?: ExamQuestionDto[];
}

// questionId -> answer (a number, a list of numbers or text). Only the
// answers that changed need to be sent. The service checks every value.
export class ExamAnswersDto {
  @IsOptional()
  @IsObject()
  answers?: Record<string, unknown>;
}

export class ExamEventDto {
  @IsIn(CLIENT_PROCTOR_TYPES as unknown as string[])
  type!: string;

  // Seconds away (only for "back").
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(3600)
  seconds?: number;
}

export class ExamEventsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ExamEventDto)
  events!: ExamEventDto[];
}

export class GradeExamQuestionDto {
  @IsString()
  @Matches(/^[a-f0-9]{8}$/)
  questionId!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  marks!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  feedback?: string;
}

// Marks given by the teacher for the written answers of one student.
export class GradeExamAttemptDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => GradeExamQuestionDto)
  grades!: GradeExamQuestionDto[];
}

/* ------------------------------------------------------- assignments */

export const ASSIGNMENT_TYPES = ['any', 'text', 'file', 'link'] as const;

export const ANSWER_MODES = ['off', 'optional', 'required'] as const;

export class SectionFileSlotDto {
  // Given for a slot that already exists.
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]{4,20}$/)
  id?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  label!: string;

  @IsBoolean()
  required!: boolean;

  @IsBoolean()
  pdfOnly!: boolean;
}

export class SectionTableDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(60, { each: true })
  columns!: string[];

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  rowCount!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(30)
  rowLabel!: string;
}

export class AssignmentSectionDto {
  // Given for a section that already exists.
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]{4,20}$/)
  id?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(150)
  title!: string;

  @IsString()
  @MaxLength(4000)
  question!: string;

  // 0 = not marked.
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  marks!: number;

  @IsIn(ANSWER_MODES as unknown as string[])
  text!: (typeof ANSWER_MODES)[number];

  @IsIn(ANSWER_MODES as unknown as string[])
  link!: (typeof ANSWER_MODES)[number];

  @IsArray()
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => SectionFileSlotDto)
  files!: SectionFileSlotDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => SectionTableDto)
  table?: SectionTableDto | null;
}

// The parts shared by create and update.
export class AssignmentExtrasDto {
  // Section by section work. An empty list = one simple answer.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => AssignmentSectionDto)
  sections?: AssignmentSectionDto[];

  // An uploaded PDF (purpose "assignment_instruction"). null removes it.
  @IsOptional()
  @IsMongoId()
  instructionFileId?: string | null;

  @IsOptional()
  @IsBoolean()
  noAi?: boolean;

  // Admin only: the teachers who see and mark it. [] = Admins only.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsMongoId({ each: true })
  teacherIds?: string[];
}

export class CreateAssignmentDto extends AssignmentExtrasDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  instructions?: string;

  @IsDateString()
  dueAt!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  maxMarks!: number;

  @IsOptional()
  @IsBoolean()
  allowLate?: boolean;

  // What the student must hand in. Default: any.
  @IsOptional()
  @IsIn(ASSIGNMENT_TYPES as unknown as string[])
  type?: (typeof ASSIGNMENT_TYPES)[number];

  // 0 = no limit.
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10)
  maxAttempts?: number;

  @IsOptional()
  @IsMongoId()
  sessionId?: string | null;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';
}

export class UpdateAssignmentDto extends AssignmentExtrasDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  instructions?: string;

  @IsOptional()
  @IsDateString()
  dueAt?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  maxMarks?: number;

  @IsOptional()
  @IsBoolean()
  allowLate?: boolean;

  @IsOptional()
  @IsIn(ASSIGNMENT_TYPES as unknown as string[])
  type?: (typeof ASSIGNMENT_TYPES)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10)
  maxAttempts?: number;

  @IsOptional()
  @IsMongoId()
  sessionId?: string | null;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';
}

export class SubmitAssignmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  text?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  link?: string;

  // An uploaded file (purpose "assignment_submission").
  @IsOptional()
  @IsMongoId()
  fileId?: string;

  // "This is my own work, not written by AI" (needed when AI is not allowed).
  @IsOptional()
  @IsBoolean()
  agree?: boolean;
}

export class DraftRowDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(19)
  index!: number;

  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(1500, { each: true })
  cells!: string[];
}

export class DraftFileDto {
  @IsString()
  @Matches(/^[a-z0-9]{4,20}$/)
  slotId!: string;

  // null removes the file.
  @IsOptional()
  @IsMongoId()
  fileId?: string | null;
}

// Saves only the parts of one section that are sent.
export class SaveDraftDto {
  @IsString()
  @Matches(/^[a-z0-9]{4,20}$/)
  sectionId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  text?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  link?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => DraftRowDto)
  rows?: DraftRowDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => DraftFileDto)
  file?: DraftFileDto;
}

// A teacher sends the work back to the student to change it.
export class ReturnSubmissionDto {
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  note!: string;
}

export class SectionReviewDto {
  @IsString()
  @Matches(/^[a-z0-9]{4,20}$/)
  sectionId!: string;

  // Half marks are allowed. null = not marked yet.
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  marks?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  feedback?: string;
}

export class GradeSubmissionDto {
  // Simple assignments. With sections the total is counted from them.
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  marks?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => SectionReviewDto)
  sections?: SectionReviewDto[];

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  feedback?: string;

  // false = only keep it for later, the student sees nothing yet.
  @IsOptional()
  @IsBoolean()
  release?: boolean;

  // The version the teacher was reading (a newer one must be read first).
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  attempt?: number;

  // When the marks on the screen were saved ('' = none yet). Stops two teachers
  // from writing over each other.
  @IsOptional()
  @IsString()
  @MaxLength(40)
  seen?: string;
}

// The whole work is cancelled because an answer was written by AI.
export class CancelSubmissionDto {
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15)
  @IsString({ each: true })
  sectionIds?: string[];
}

/* --------------------------------------------------------------- files */

export const FILE_UPLOAD_PURPOSES = [
  'resource',
  'resource_instruction',
  'exam_question_image',
  'exam_answer',
  'assignment_submission',
  'assignment_instruction',
  'finance_invoice',
] as const;

// The text fields that come with the uploaded file (multipart form).
export class UploadFileDto {
  @IsIn(FILE_UPLOAD_PURPOSES as unknown as string[])
  purpose!: (typeof FILE_UPLOAD_PURPOSES)[number];

  @IsOptional()
  @IsMongoId()
  batchId?: string;

  @IsOptional()
  @IsMongoId()
  examId?: string;

  @IsOptional()
  @IsMongoId()
  assignmentId?: string;
}

export class ResourceCommentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  text!: string;
}