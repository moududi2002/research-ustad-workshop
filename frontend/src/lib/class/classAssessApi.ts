// frontend/src/lib/class/classAssessApi.ts
//
// Exams, assignments, grading and results.

import { classApi } from './classApi';
import type { FileInfo } from './classFilesApi';
import { AvatarInfo } from './classProfileApi';

export type PublishStatus = 'draft' | 'published';

/* ------------------------------------------------------ batch picker */

export interface AssessBatchOption {
  id: string;
  code: string;
  name: string;
  courseTitle: string;
}

export async function listAssessBatches() {
  const { data } = await classApi.get<{ rows: AssessBatchOption[] }>('/assess/batches');
  return data.rows;
}

/* ------------------------------------------------------------ exams */

export type ExamQuestionType =
  | 'single'
  | 'multiple'
  | 'truefalse'
  | 'short'
  | 'long'
  | 'code'
  | 'file';

// single/truefalse: option number, multiple: option numbers, others: text.
export type ExamAnswer = number | number[] | string;

export const QUESTION_TYPE_LABEL: Record<ExamQuestionType, string> = {
  single: 'Single choice',
  multiple: 'Multiple select',
  truefalse: 'True / False',
  short: 'Short answer',
  long: 'Long answer',
  code: 'Code',
  file: 'File upload',
};

// Written answers are read and marked by a teacher.
export const needsTeacherType = (type: ExamQuestionType) =>
  type === 'long' || type === 'code' || type === 'file';

export interface ExamQuestion {
  id: string;
  type: ExamQuestionType;
  text: string;
  imageUrl?: string;
  // an uploaded picture (instead of a link)
  imageFileId?: string;
  options: string[];
  correctIndex: number;
  correctIndexes?: number[];
  partialCredit?: boolean;
  acceptedAnswers?: string[];
  language?: string;
  explanation?: string;
  marks: number;
}

export interface ManagedExam {
  id: string;
  batchId: string;
  title: string;
  description: string;
  status: PublishStatus;
  startsAt: string | null;
  endsAt: string | null;
  durationMinutes: number;
  totalMarks: number;
  passMarks: number;
  showAnswers: boolean;
  negativeMarking: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  questionPoolSize: number;
  // Record tab switches, copy and paste; submit after this many times away (0 = only record).
  monitor: boolean;
  violationLimit: number;
  questionCount: number;
  questions: ExamQuestion[];
  attemptCount: number;
}

export interface ExamBody {
  title: string;
  description: string;
  durationMinutes: number;
  startsAt: string | null;
  endsAt: string | null;
  passMarks: number;
  showAnswers: boolean;
  negativeMarking: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  questionPoolSize: number;
  monitor: boolean;
  violationLimit: number;
  status: PublishStatus;
  questions: {
    id?: string;
    type: ExamQuestionType;
    text: string;
    imageUrl?: string;
    imageFileId?: string;
    options?: string[];
    correctIndex?: number;
    correctIndexes?: number[];
    partialCredit?: boolean;
    acceptedAnswers?: string[];
    language?: string;
    explanation?: string;
    marks: number;
  }[];
}

export async function getManagedExams(batchId: string) {
  const { data } = await classApi.get<{
    batch: { id: string; code: string; name: string };
    rows: ManagedExam[];
  }>(`/assess/batches/${batchId}/exams`);
  return data;
}

export async function saveExam(batchId: string, id: string | null, body: Partial<ExamBody>) {
  if (id) await classApi.patch(`/assess/exams/${id}`, body);
  else await classApi.post(`/assess/batches/${batchId}/exams`, body);
}

export async function setExamStatus(id: string, status: PublishStatus) {
  await classApi.patch(`/assess/exams/${id}`, { status });
}

export async function deleteExam(id: string) {
  await classApi.delete(`/assess/exams/${id}`);
}

export interface ExamAttemptRow {
  userId: string;
  fullName: string;
  studentId: string | null;
  avatar: AvatarInfo;
  state: 'not_started' | 'in_progress' | 'submitted' | 'needs_review';
  score: number | null;
  provisionalScore: number | null;
  pendingCount: number;
  percent: number | null;
  passed: boolean | null;
  submittedAt: string | null;
  autoSubmitted: boolean;
  // Closed by the monitor (the student left the exam too many times).
  monitorSubmitted: boolean;
  // null = nothing recorded.
  monitor: { violations: number; awaySeconds: number; copyPaste: number; resumes: number } | null;
}

export interface ExamAttempts {
  exam: { id: string; title: string; totalMarks: number; passMarks: number };
  summary: {
    students: number;
    submitted: number;
    needsReview: number;
    average: number | null;
    highest: number | null;
    lowest: number | null;
  };
  rows: ExamAttemptRow[];
}

export async function getExamAttempts(id: string) {
  const { data } = await classApi.get<ExamAttempts>(`/assess/exams/${id}/attempts`);
  return data;
}

/* --------------------------------------------------- manual evaluation */

export interface AttemptQuestion {
  id: string;
  type: ExamQuestionType;
  text: string;
  imageUrl: string | null;
  imageFileId: string | null;
  marks: number;
  options: string[];
  language: string | null;
  correctIndex: number;
  correctIndexes: number[];
  acceptedAnswers: string[];
  explanation: string;
  answer: ExamAnswer | null;
  // An uploaded file answer (name and size).
  answerFile: FileInfo | null;
  // The mark so far (null = waiting for the teacher).
  earned: number | null;
  correct: boolean | null;
  graded: boolean;
  feedback: string;
  needsGrading: boolean;
}

export type MonitorEventType =
  | 'tab_hidden'
  | 'window_blur'
  | 'fullscreen_exit'
  | 'copy'
  | 'paste'
  | 'cut'
  | 'context_menu'
  | 'back'
  | 'resume';

export interface MonitorLog {
  enabled: boolean;
  limit: number;
  violations: number;
  awaySeconds: number;
  counts: Partial<Record<MonitorEventType, number>>;
  // Newest first (at most 100).
  events: { at: string; type: MonitorEventType; seconds: number | null }[];
}

export interface AttemptDetail {
  exam: { id: string; title: string; totalMarks: number; passMarks: number; negativeMarking: number };
  student: { userId: string; fullName: string; studentId: string | null; avatar: AvatarInfo };
  submittedAt: string;
  autoSubmitted: boolean;
  monitorSubmitted: boolean;
  monitor: MonitorLog | null;
  evaluation: 'pending' | 'done';
  score: number;
  pendingCount: number;
  questions: AttemptQuestion[];
}

export async function getAttemptDetail(examId: string, userId: string) {
  const { data } = await classApi.get<AttemptDetail>(`/assess/exams/${examId}/attempts/${userId}`);
  return data;
}

export async function gradeAttempt(
  examId: string,
  userId: string,
  grades: { questionId: string; marks: number; feedback?: string }[],
) {
  const { data } = await classApi.patch<AttemptDetail>(
    `/assess/exams/${examId}/attempts/${userId}/grade`,
    { grades },
  );
  return data;
}

/* ------------------------------------------------------ assignments */

export type AssignmentType = 'any' | 'text' | 'file' | 'link';

export const ASSIGNMENT_TYPES: { value: AssignmentType; label: string; hint: string }[] = [
  { value: 'any', label: 'Anything', hint: 'Text, a link or a file — at least one.' },
  { value: 'text', label: 'Written answer', hint: 'Students must write an answer.' },
  { value: 'file', label: 'File upload', hint: 'Students must attach a file.' },
  { value: 'link', label: 'Link', hint: 'Students must add a link (Drive, GitHub...).' },
];

export function assignmentTypeLabel(type: AssignmentType) {
  return ASSIGNMENT_TYPES.find((t) => t.value === type)?.label ?? 'Anything';
}

// Is a part of a section asked for?
export type AnswerMode = 'off' | 'optional' | 'required';

export interface SectionFileSlot {
  id: string;
  label: string;
  required: boolean;
  pdfOnly: boolean;
}

export interface SectionTable {
  columns: string[];
  rowCount: number;
  rowLabel: string;
}

// One question of an assignment with its own answer and marks.
export interface AssignmentSection {
  id: string;
  title: string;
  question: string;
  // 0 = not marked.
  marks: number;
  text: AnswerMode;
  link: AnswerMode;
  files: SectionFileSlot[];
  // An uploaded file of the same section is accepted instead of the table.
  table?: SectionTable;
}

export interface SectionAnswer {
  text: string;
  link: string;
  files: Record<string, FileInfo | null>;
  rows: string[][];
}

export type SectionAnswers = Record<string, SectionAnswer>;

export interface ManagedAssignment {
  id: string;
  // Its name in the link.
  slug?: string;
  batchId: string;
  sessionId: string | null;
  title: string;
  instructions: string;
  dueAt: string;
  maxMarks: number;
  allowLate: boolean;
  type: AssignmentType;
  // 0 = students may send as many versions as they like.
  maxAttempts: number;
  status: PublishStatus;
  sections: AssignmentSection[];
  noAi: boolean;
  // Only these teachers (and Admins) see and mark it. [] = Admins only.
  teacherIds: string[];
  teacherNames: string[];
  instructionFile: FileInfo | null;
  submissionCount: number;
  // Handed in and not marked yet.
  waitingCount: number;
}

// New sections and file slots have no id yet.
export type SectionBody = Omit<AssignmentSection, 'id' | 'files' | 'table'> & {
  id?: string;
  files: (Omit<SectionFileSlot, 'id'> & { id?: string })[];
  table: SectionTable | null;
};

export interface AssignmentBody {
  title: string;
  instructions: string;
  dueAt: string;
  maxMarks: number;
  allowLate: boolean;
  type: AssignmentType;
  maxAttempts: number;
  status: PublishStatus;
  sessionId: string | null;
  sections: SectionBody[];
  noAi: boolean;
  teacherIds: string[];
  instructionFileId: string | null;
}

export interface ManagedAssignments {
  batch: { id: string; code: string; name: string };
  studentCount: number;
  sessions: { id: string; title: string; teacherIds: string[] }[];
  // Everyone who teaches in this batch.
  teachers: { id: string; name: string }[];
  rows: ManagedAssignment[];
}

export async function getManagedAssignments(batchId: string) {
  const { data } = await classApi.get<ManagedAssignments>(`/assess/batches/${batchId}/assignments`);
  return data;
}

export async function saveAssignment(
  batchId: string,
  id: string | null,
  body: Partial<AssignmentBody>,
) {
  if (id) await classApi.patch(`/assess/assignments/${id}`, body);
  else await classApi.post(`/assess/batches/${batchId}/assignments`, body);
}

export async function setAssignmentStatus(id: string, status: PublishStatus) {
  await classApi.patch(`/assess/assignments/${id}`, { status });
}

export async function deleteAssignment(id: string) {
  await classApi.delete(`/assess/assignments/${id}`);
}

export interface SubmissionVersion {
  attempt: number;
  text: string;
  link: string;
  file: FileInfo | null;
  answers: SectionAnswers;
  submittedAt: string;
  late: boolean;
}

export interface SectionReview {
  marks?: number;
  feedback?: string;
}

export interface SubmissionRow {
  userId: string;
  fullName: string;
  studentId: string | null;
  avatar: AvatarInfo;
  submitted: boolean;
  // Writing, but nothing handed in yet.
  started: boolean;
  submissionId: string | null;
  text: string;
  link: string;
  file: FileInfo | null;
  answers: SectionAnswers;
  submittedAt: string | null;
  late: boolean;
  // Which attempt this is (0 = nothing sent) and the older versions, newest first.
  attempt: number;
  history: SubmissionVersion[];
  returnedAt: string | null;
  returnNote: string;
  marks: number | null;
  feedback: string;
  gradedAt: string | null;
  // What the teacher saved, also before the marks are given.
  review: { sections: Record<string, SectionReview>; feedback: string; savedAt: string } | null;
  cancelled: { at: string; reason: string; sectionIds: string[] } | null;
}

export interface AssignmentSubmissions {
  assignment: Omit<ManagedAssignment, 'submissionCount' | 'waitingCount' | 'teacherNames'>;
  summary: { students: number; submitted: number; graded: number };
  rows: SubmissionRow[];
}

export async function getSubmissions(id: string) {
  const { data } = await classApi.get<AssignmentSubmissions>(`/assess/assignments/${id}/submissions`);
  return data;
}

export async function gradeSubmission(
  id: string,
  body: {
    marks?: number;
    sections?: { sectionId: string; marks: number | null; feedback: string }[];
    feedback: string;
    // false = keep it for later, the student sees nothing yet.
    release: boolean;
    attempt: number;
    // When the marks on the screen were saved, '' = none yet.
    seen: string;
  },
) {
  const { data } = await classApi.patch<{ seen: string }>(`/assess/submissions/${id}/grade`, body);
  return data.seen;
}

// Cancels the whole work because of an AI-written answer.
export async function cancelSubmission(id: string, reason: string, sectionIds: string[]) {
  await classApi.post(`/assess/submissions/${id}/cancel`, { reason, sectionIds });
}

export async function restoreSubmission(id: string) {
  await classApi.post(`/assess/submissions/${id}/restore`);
}

export async function returnSubmission(id: string, note: string) {
  await classApi.post(`/assess/submissions/${id}/return`, { note });
}

/* -------------------------------------------------------- gradebook */

export interface Gradebook {
  batch: { id: string; code: string; name: string };
  maxTotal: number;
  exams: { id: string; title: string; totalMarks: number }[];
  assignments: { id: string; title: string; maxMarks: number }[];
  rows: {
    userId: string;
    fullName: string;
    studentId: string | null;
    avatar: AvatarInfo;
    examScores: (number | null)[];
    assignmentScores: (number | null)[];
    total: number;
    percent: number;
    grade: LetterGrade | null;
  }[];
}

export interface LetterGrade {
  letter: string;
  point: number;
  passed: boolean;
}

export async function getGradebook(batchId: string) {
  const { data } = await classApi.get<Gradebook>(`/assess/batches/${batchId}/gradebook`);
  return data;
}

/* ---------------------------------------------------------- student */

export type StudentExamState = 'upcoming' | 'open' | 'in_progress' | 'closed' | 'submitted';

export interface StudentExamRow {
  id: string;
  // Its name in the link.
  slug?: string;
  title: string;
  description: string;
  startsAt: string | null;
  endsAt: string | null;
  durationMinutes: number;
  totalMarks: number;
  questionCount: number;
  state: StudentExamState;
  // A written answer is waiting for a teacher.
  pending: boolean;
  score: number | null;
  passed: boolean | null;
}

export async function getStudentExams(batchId: string) {
  const { data } = await classApi.get<{ rows: StudentExamRow[] }>(`/learn/batches/${batchId}/exams`);
  return data.rows;
}

export interface ExamPaperQuestion {
  id: string;
  type: ExamQuestionType;
  text: string;
  imageUrl: string | null;
  imageFileId: string | null;
  // In the order this student sees them.
  options: string[];
  // Original number of each shown option (answers use these numbers).
  optionIndexes?: number[];
  language: string | null;
  marks: number;
}

export interface ExamStart {
  exam: {
    id: string;
    batchId: string;
    title: string;
    description: string;
    durationMinutes: number;
    totalMarks: number;
    negativeMarking: number;
    monitor: boolean;
    violationLimit: number;
  };
  // Times the student has already left the exam page.
  violations: number;
  questions: ExamPaperQuestion[];
  answers: Record<string, ExamAnswer>;
  // Name and size of uploaded answers, by file id.
  answerFiles: Record<string, FileInfo>;
  startedAt: string;
  deadlineAt: string;
  serverNow: string;
}

export async function startExam(id: string) {
  const { data } = await classApi.post<ExamStart>(`/learn/exams/${id}/start`);
  return data;
}

// Only the changed answers are sent. null clears an answer.
export type AnswerChanges = Record<string, ExamAnswer | null>;

export async function saveExamAnswers(id: string, answers: AnswerChanges) {
  const { data } = await classApi.put<{ saved: boolean; finalized: boolean }>(
    `/learn/exams/${id}/answers`,
    { answers },
  );
  return data;
}

export type ExamEvent = { type: Exclude<MonitorEventType, 'resume'>; seconds?: number };

// Tells the server the student left the page, copied or pasted.
export async function sendExamEvents(id: string, events: ExamEvent[]) {
  const { data } = await classApi.post<{
    recorded: boolean;
    monitor: boolean;
    finalized: boolean;
    violations?: number;
    limit?: number;
  }>(`/learn/exams/${id}/events`, { events });
  return data;
}

export interface ExamReviewItem {
  id: string;
  type: ExamQuestionType;
  text: string;
  imageUrl: string | null;
  imageFileId: string | null;
  options: string[];
  marks: number;
  language: string | null;
  yourAnswer: ExamAnswer | null;
  yourFile: FileInfo | null;
  correctIndex: number;
  correctIndexes: number[];
  acceptedAnswers: string[];
  explanation: string;
  correct: boolean | null;
  earned: number;
  feedback: string;
}

export interface ExamResult {
  exam: { id: string; batchId: string; title: string; slug?: string; batchSlug?: string };
  // true = a teacher is still reading the written answers.
  pending: boolean;
  pendingCount: number;
  score: number | null;
  provisionalScore: number | null;
  totalMarks: number;
  percent: number | null;
  passed: boolean | null;
  submittedAt: string;
  autoSubmitted: boolean;
  review: ExamReviewItem[] | null;
  teacherFeedback: { id: string; text: string; marks: number; earned: number; feedback: string }[];
}

export async function submitExam(id: string, answers: AnswerChanges) {
  const { data } = await classApi.post<ExamResult>(`/learn/exams/${id}/submit`, { answers });
  return data;
}

export async function getExamResult(id: string) {
  const { data } = await classApi.get<ExamResult>(`/learn/exams/${id}/result`);
  return data;
}

export type StudentAssignmentState = 'todo' | 'submitted' | 'graded' | 'returned' | 'missed';

export interface StudentAssignment {
  id: string;
  // Its name in the link.
  slug?: string;
  batchSlug?: string;
  batchId: string;
  // The class it belongs to.
  className: string | null;
  instructionFile: FileInfo | null;
  // 0 = one simple answer, otherwise it opens on its own page.
  sectionCount: number;
  noAi: boolean;
  // Something is saved (list only).
  started?: boolean;
  title: string;
  instructions: string;
  dueAt: string;
  maxMarks: number;
  allowLate: boolean;
  type: AssignmentType;
  maxAttempts: number;
  attempts: number;
  // null = no limit.
  attemptsLeft: number | null;
  overdue: boolean;
  state: StudentAssignmentState;
  canSubmit: boolean;
  submission: {
    attempt: number;
    returnNote: string;
    text: string;
    link: string;
    file: FileInfo | null;
    submittedAt: string;
    late: boolean;
    marks: number | null;
    feedback: string;
    cancelled: { reason: string; sectionIds: string[] } | null;
  } | null;
}

export interface StudentAssignmentDetail extends StudentAssignment {
  sections: AssignmentSection[];
  answers: SectionAnswers;
  // Marks and comments per section, once the student may see them.
  review: Record<string, { marks: number | null; feedback: string }> | null;
  draftSavedAt: string | null;
  // Saved changes that were not sent to the teacher yet.
  unsent: boolean;
}

export async function getStudentAssignment(id: string) {
  const { data } = await classApi.get<{ assignment: StudentAssignmentDetail }>(`/learn/assignments/${id}`);
  return data.assignment;
}

// Only the parts that changed. Saving is not handing in.
export async function saveAssignmentDraft(
  id: string,
  body: {
    sectionId: string;
    text?: string;
    link?: string;
    rows?: { index: number; cells: string[] }[];
    file?: { slotId: string; fileId: string | null };
  },
) {
  const { data } = await classApi.put<{ savedAt: string }>(`/learn/assignments/${id}/draft`, body);
  return data.savedAt;
}

export async function submitSections(id: string, agree: boolean) {
  const { data } = await classApi.post<{ assignment: StudentAssignmentDetail }>(
    `/learn/assignments/${id}/submit`,
    { agree },
  );
  return data.assignment;
}

export async function getStudentAssignments(batchId: string) {
  const { data } = await classApi.get<{ rows: StudentAssignment[] }>(`/learn/batches/${batchId}/assignments`);
  return data.rows;
}

export async function submitAssignment(
  id: string,
  body: { text: string; link: string; fileId?: string; agree?: boolean },
) {
  const { data } = await classApi.post<{ assignment: StudentAssignment }>(
    `/learn/assignments/${id}/submit`,
    {
      text: body.text,
      ...(body.link ? { link: body.link } : {}),
      ...(body.fileId ? { fileId: body.fileId } : {}),
      ...(body.agree ? { agree: true } : {}),
    },
  );
  return data.assignment;
}

export interface MyResults {
  exams: { id: string; title: string; totalMarks: number; pending?: boolean; score: number | null; passed: boolean | null }[];
  assignments: {
    id: string;
    title: string;
    maxMarks: number;
    status: 'not_submitted' | 'waiting' | 'returned' | 'graded';
    marks: number | null;
    feedback: string;
    cancelled?: boolean;
  }[];
  summary: { earned: number; possible: number; percent: number | null; grade: LetterGrade | null };
}

export async function getMyResults(batchId: string) {
  const { data } = await classApi.get<MyResults>(`/learn/batches/${batchId}/results`);
  return data;
}