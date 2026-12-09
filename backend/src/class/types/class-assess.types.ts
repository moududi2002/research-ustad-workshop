// backend/src/class/types/class-assess.types.ts
//
// Exams (multiple choice, auto-graded), assignments (text / link, graded by
// a teacher) and their results.

import { ObjectId } from 'mongodb';

export type PublishStatus = 'draft' | 'published';

export interface ExamQuestion {
  // Stable id, so answers keep pointing to the right question after edits.
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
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
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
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
  // questionId -> chosen option index
  answers: Record<string, number>;
  // null while the student is still writing.
  submittedAt: Date | null;
  score?: number;
  totalMarks?: number;
  autoSubmitted?: boolean;
}

export interface ClassAssignment {
  _id: ObjectId;
  courseId: ObjectId;
  batchId: ObjectId;
  sessionId?: ObjectId;
  title: string;
  instructions: string;
  dueAt: Date;
  maxMarks: number;
  // Accept submissions after the due time (they are marked late).
  allowLate: boolean;
  status: PublishStatus;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassSubmission {
  _id: ObjectId;
  assignmentId: ObjectId;
  batchId: ObjectId;
  userId: ObjectId;
  studentId?: string;
  text?: string;
  link?: string;
  submittedAt: Date;
  updatedAt: Date;
  late: boolean;
  marks?: number;
  feedback?: string;
  gradedBy?: string;
  gradedAt?: Date;
}