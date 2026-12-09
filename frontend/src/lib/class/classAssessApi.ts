// frontend/src/lib/class/classAssessApi.ts
//
// Exams, assignments, grading and results.

import { classApi } from './classApi';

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

export interface ExamQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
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
  status: PublishStatus;
  questions: { id?: string; text: string; options: string[]; correctIndex: number; marks: number }[];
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
  state: 'not_started' | 'in_progress' | 'submitted';
  score: number | null;
  percent: number | null;
  passed: boolean | null;
  submittedAt: string | null;
  autoSubmitted: boolean;
}

export interface ExamAttempts {
  exam: { id: string; title: string; totalMarks: number; passMarks: number };
  summary: {
    students: number;
    submitted: number;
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

/* ------------------------------------------------------ assignments */

export interface ManagedAssignment {
  id: string;
  batchId: string;
  sessionId: string | null;
  title: string;
  instructions: string;
  dueAt: string;
  maxMarks: number;
  allowLate: boolean;
  status: PublishStatus;
  submissionCount: number;
}

export interface AssignmentBody {
  title: string;
  instructions: string;
  dueAt: string;
  maxMarks: number;
  allowLate: boolean;
  status: PublishStatus;
  sessionId: string | null;
}

export async function getManagedAssignments(batchId: string) {
  const { data } = await classApi.get<{
    batch: { id: string; code: string; name: string };
    studentCount: number;
    rows: ManagedAssignment[];
  }>(`/assess/batches/${batchId}/assignments`);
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

export interface SubmissionRow {
  userId: string;
  fullName: string;
  studentId: string | null;
  submitted: boolean;
  submissionId: string | null;
  text: string;
  link: string;
  submittedAt: string | null;
  late: boolean;
  marks: number | null;
  feedback: string;
  gradedAt: string | null;
}

export interface AssignmentSubmissions {
  assignment: Omit<ManagedAssignment, 'submissionCount'>;
  summary: { students: number; submitted: number; graded: number };
  rows: SubmissionRow[];
}

export async function getSubmissions(id: string) {
  const { data } = await classApi.get<AssignmentSubmissions>(`/assess/assignments/${id}/submissions`);
  return data;
}

export async function gradeSubmission(id: string, marks: number, feedback: string) {
  await classApi.patch(`/assess/submissions/${id}/grade`, { marks, feedback });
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
    examScores: (number | null)[];
    assignmentScores: (number | null)[];
    total: number;
    percent: number;
  }[];
}

export async function getGradebook(batchId: string) {
  const { data } = await classApi.get<Gradebook>(`/assess/batches/${batchId}/gradebook`);
  return data;
}

/* ---------------------------------------------------------- student */

export type StudentExamState = 'upcoming' | 'open' | 'in_progress' | 'closed' | 'submitted';

export interface StudentExamRow {
  id: string;
  title: string;
  description: string;
  startsAt: string | null;
  endsAt: string | null;
  durationMinutes: number;
  totalMarks: number;
  questionCount: number;
  state: StudentExamState;
  score: number | null;
  passed: boolean | null;
}

export async function getStudentExams(batchId: string) {
  const { data } = await classApi.get<{ rows: StudentExamRow[] }>(`/learn/batches/${batchId}/exams`);
  return data.rows;
}

export interface ExamStart {
  exam: { id: string; batchId: string; title: string; description: string; durationMinutes: number; totalMarks: number };
  questions: { id: string; text: string; options: string[]; marks: number }[];
  answers: Record<string, number>;
  startedAt: string;
  deadlineAt: string;
  serverNow: string;
}

export async function startExam(id: string) {
  const { data } = await classApi.post<ExamStart>(`/learn/exams/${id}/start`);
  return data;
}

export async function saveExamAnswers(id: string, answers: Record<string, number>) {
  const { data } = await classApi.put<{ saved: boolean; finalized: boolean }>(
    `/learn/exams/${id}/answers`,
    { answers },
  );
  return data;
}

export interface ExamResult {
  exam: { id: string; batchId: string; title: string };
  score: number;
  totalMarks: number;
  percent: number;
  passed: boolean | null;
  submittedAt: string;
  autoSubmitted: boolean;
  review:
    | {
        id: string;
        text: string;
        options: string[];
        marks: number;
        yourAnswer: number | null;
        correctIndex: number;
        earned: number;
      }[]
    | null;
}

export async function submitExam(id: string, answers: Record<string, number>) {
  const { data } = await classApi.post<ExamResult>(`/learn/exams/${id}/submit`, { answers });
  return data;
}

export async function getExamResult(id: string) {
  const { data } = await classApi.get<ExamResult>(`/learn/exams/${id}/result`);
  return data;
}

export type StudentAssignmentState = 'todo' | 'submitted' | 'graded' | 'missed';

export interface StudentAssignment {
  id: string;
  title: string;
  instructions: string;
  dueAt: string;
  maxMarks: number;
  allowLate: boolean;
  overdue: boolean;
  state: StudentAssignmentState;
  canSubmit: boolean;
  submission: {
    text: string;
    link: string;
    submittedAt: string;
    late: boolean;
    marks: number | null;
    feedback: string;
  } | null;
}

export async function getStudentAssignments(batchId: string) {
  const { data } = await classApi.get<{ rows: StudentAssignment[] }>(`/learn/batches/${batchId}/assignments`);
  return data.rows;
}

export async function submitAssignment(id: string, body: { text: string; link: string }) {
  const { data } = await classApi.post<{ assignment: StudentAssignment }>(
    `/learn/assignments/${id}/submit`,
    { text: body.text, ...(body.link ? { link: body.link } : {}) },
  );
  return data.assignment;
}

export interface MyResults {
  exams: { id: string; title: string; totalMarks: number; score: number | null; passed: boolean | null }[];
  assignments: {
    id: string;
    title: string;
    maxMarks: number;
    status: 'not_submitted' | 'waiting' | 'graded';
    marks: number | null;
    feedback: string;
  }[];
  summary: { earned: number; possible: number; percent: number | null };
}

export async function getMyResults(batchId: string) {
  const { data } = await classApi.get<MyResults>(`/learn/batches/${batchId}/results`);
  return data;
}