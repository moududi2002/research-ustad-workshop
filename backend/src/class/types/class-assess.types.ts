// backend/src/class/types/class-assess.types.ts
//
// Exams (many question types, auto and manual marking), assignments (text / link, graded by
// a teacher) and their results.

import { ObjectId } from 'mongodb';

export type PublishStatus = 'draft' | 'published';

export type ExamQuestionType =
  | 'single'
  | 'multiple'
  | 'truefalse'
  | 'short'
  | 'long'
  | 'code'
  | 'file';

// single/truefalse: option number, multiple: option numbers,
// short/long/code: text, file: an uploaded file ("file:<id>") or a link.
export type ExamAnswer = number | number[] | string;

// Types a teacher has to read and mark (unless a short answer has accepted
// answers to compare with).
export const MANUAL_TYPES: ExamQuestionType[] = ['long', 'code', 'file'];

export interface ExamQuestion {
  // Stable id, so answers keep pointing to the right question after edits.
  id: string;
  // Older exams have no type: they are single choice.
  type?: ExamQuestionType;
  text: string;
  // An optional picture shown with the question (https link).
  imageUrl?: string;
  // Or an uploaded picture (id in class_files). Replaces imageUrl.
  imageFileId?: string;
  // single / multiple / truefalse only; empty for written types.
  options: string[];
  // single / truefalse.
  correctIndex: number;
  // multiple.
  correctIndexes?: number[];
  // multiple: part of the marks for a part-correct answer (no negative).
  partialCredit?: boolean;
  // short: answers that are marked right automatically (any case).
  acceptedAnswers?: string[];
  // code: label shown to the student (for example "Python").
  language?: string;
  // Shown in the review.
  explanation?: string;
  marks: number;
}

export interface ClassExam {
  _id: ObjectId;
  courseId: ObjectId;
  batchId: ObjectId;
  title: string;
  description: string;
  status: PublishStatus;
  // The exam can be started only between these two times (optional).
  startsAt?: Date;
  endsAt?: Date;
  durationMinutes: number;
  questions: ExamQuestion[];
  totalMarks: number;
  passMarks: number;
  // Show the correct answers after the student has submitted and the exam is closed.
  showAnswers: boolean;
  // Part of a question's marks taken off for a wrong answer (0 = off, 0.25 ...).
  negativeMarking?: number;
  // Every student gets the questions / options in a different order.
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  // Every student gets this many questions picked at random from the pool.
  questionPoolSize?: number;
  // Record when a student leaves the exam page, copies or pastes.
  monitor?: boolean;
  // The exam is submitted automatically when a student leaves this many
  // times (0 = never, only record).
  violationLimit?: number;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ManualGrade {
  marks: number;
  feedback?: string;
}

export interface ClassExamAttempt {
  _id: ObjectId;
  examId: ObjectId;
  batchId: ObjectId;
  userId: ObjectId;
  studentId?: string;
  startedAt: Date;
  // Server side time limit: start + duration, never after the exam closes.
  deadlineAt: Date;
  // questionId -> answer
  answers: Record<string, ExamAnswer>;
  // The questions this student got, in order (random pick / order).
  questionIds?: string[];
  // questionId -> original option numbers in the order shown.
  optionOrder?: Record<string, number[]>;
  // null while the student is still writing.
  submittedAt: Date | null;
  score?: number;
  totalMarks?: number;
  autoSubmitted?: boolean;
  // Marks given by a teacher, by question (also overrides an automatic mark).
  manual?: Record<string, ManualGrade>;
  // pending = a teacher still has to read some answers. Missing = done.
  evaluation?: 'pending' | 'done';
  gradedBy?: string;
  gradedAt?: Date;
  // Monitoring log (only when the exam has monitoring on).
  proctor?: ProctorLog;
  // Closed by the monitor because the student left too many times.
  monitorSubmitted?: boolean;
}

export type ProctorEventType =
  | 'tab_hidden'
  | 'window_blur'
  | 'fullscreen_exit'
  | 'copy'
  | 'paste'
  | 'cut'
  | 'context_menu'
  | 'back'
  | 'resume';

export interface ProctorEvent {
  at: Date;
  type: ProctorEventType;
  seconds?: number;
}

export interface ProctorLog {
  counts: Partial<Record<ProctorEventType, number>>;
  // Times the student left the exam (tab, window, full screen).
  violations: number;
  // Total time away, as reported by the browser.
  awaySeconds: number;
  // Newest 100.
  events: ProctorEvent[];
}

// What a student has to hand in. Missing = any (text, link or file).
export type AssignmentType = 'any' | 'text' | 'file' | 'link';

// Is a part of a section asked for?
export type AnswerMode = 'off' | 'optional' | 'required';

// One named file of a section, for example "Highlighted paper 1".
export interface SectionFileSlot {
  id: string;
  label: string;
  required: boolean;
  pdfOnly: boolean;
}

// A table the student fills in (for example a literature review matrix).
export interface SectionTable {
  columns: string[];
  rowCount: number;
  // Name of a row: "Paper" gives Paper 1, Paper 2 ...
  rowLabel: string;
}

// One question of an assignment, with its own answer and its own marks.
export interface AssignmentSection {
  // Stable id, so answers keep pointing to the right question after edits.
  id: string;
  title: string;
  question: string;
  // 0 = not marked (for example "upload the final report").
  marks: number;
  text: AnswerMode;
  link: AnswerMode;
  files: SectionFileSlot[];
  // With a table, an uploaded file in the same section is accepted instead.
  table?: SectionTable;
}

export interface SectionAnswer {
  text?: string;
  link?: string;
  // slot id -> file id
  files?: Record<string, ObjectId>;
  // row number (from 0) -> cells
  rows?: Record<string, string[]>;
}

// section id -> answer
export type SectionAnswers = Record<string, SectionAnswer>;

export interface ClassAssignmentDraft {
  _id: ObjectId;
  assignmentId: ObjectId;
  batchId: ObjectId;
  userId: ObjectId;
  answers: SectionAnswers;
  createdAt: Date;
  updatedAt: Date;
}

export interface SectionReview {
  marks?: number;
  feedback?: string;
}

export interface ClassAssignment {
  _id: ObjectId;
  courseId: ObjectId;
  batchId: ObjectId;
  sessionId?: ObjectId;
  title: string;
  instructions: string;
  // The question paper / guideline as a PDF (id in class_files).
  instructionFileId?: ObjectId;
  // Section by section work. Missing / empty = one simple answer (see type).
  sections?: AssignmentSection[];
  // AI-written answers are not allowed: students see a warning and must agree.
  noAi?: boolean;
  // The teachers who see and mark it (Admins always may). [] = Admins only.
  teacherIds?: ObjectId[];
  // Older assignments: one teacher, null = Admins only, missing = the one who
  // created it.
  teacherId?: ObjectId | null;
  dueAt: Date;
  maxMarks: number;
  // Accept submissions after the due time (they are marked late).
  allowLate: boolean;
  // text: a written answer is required, file: an uploaded file, link: a link.
  type?: AssignmentType;
  // How many times a student may hand in (re-submit counts). 0 / missing = no limit.
  maxAttempts?: number;
  status: PublishStatus;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

// An older version of a submission, kept when the student hands in again.
export interface SubmissionVersion {
  attempt: number;
  text: string;
  link: string;
  fileId?: ObjectId;
  answers?: SectionAnswers;
  submittedAt: Date;
  late: boolean;
}

export interface ClassSubmission {
  _id: ObjectId;
  assignmentId: ObjectId;
  batchId: ObjectId;
  userId: ObjectId;
  studentId?: string;
  text?: string;
  link?: string;
  // An uploaded file (id in class_files).
  fileId?: ObjectId;
  // Section by section work: the answers as they were handed in.
  answers?: SectionAnswers;
  submittedAt: Date;
  updatedAt: Date;
  late: boolean;
  // Number of the current version (missing = 1).
  attempts?: number;
  // Older versions, oldest first (the newest 10 are kept).
  history?: SubmissionVersion[];
  // Extra attempts a teacher gave by returning the work.
  extraAttempts?: number;
  // Set when a teacher sent the work back for changes; cleared on re-submit.
  returnedAt?: Date;
  returnedBy?: string;
  returnNote?: string;
  marks?: number;
  feedback?: string;
  gradedBy?: string;
  gradedAt?: Date;
  // Section marks and comments as the teacher last saved them. The student
  // sees them only after the marks are given or the work was sent back.
  review?: {
    sections: Record<string, SectionReview>;
    feedback: string;
    savedAt: Date;
  };
  // The whole work was cancelled (AI-written answers): marks are 0.
  cancelled?: {
    at: Date;
    by: string;
    reason: string;
    sectionIds: string[];
  };
}