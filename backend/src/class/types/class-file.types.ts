// backend/src/class/types/class-file.types.ts

import { ObjectId } from 'mongodb';

export type FilePurpose =
  | 'resource'
  // Notes for the teachers of one class, added by an Admin. Never for students.
  | 'resource_instruction'
  | 'exam_question_image'
  | 'exam_answer'
  | 'assignment_submission'
  // The question paper of an assignment (PDF), for its students.
  | 'assignment_instruction'
  // Invoice / receipt of an Investment & Earning record (Admin only).
  | 'finance_invoice';

export type FileRefType = 'resource' | 'exam' | 'exam_attempt' | 'assignment' | 'assignment_draft' | 'submission' | 'finance';

export type FileKind = 'image' | 'pdf' | 'office' | 'archive' | 'text';

// Information about an uploaded file. The bytes live on disk under a random
// name (storageKey); nothing the user typed is ever part of a path.
export interface ClassFile {
  _id: ObjectId;
  purpose: FilePurpose;
  // Who uploaded it (class user id).
  ownerId: string;
  // Finance invoices belong to no batch: FINANCE_FILE_SCOPE is used instead.
  batchId: ObjectId;
  // Student uploads belong to one exam / assignment.
  examId?: ObjectId;
  assignmentId?: ObjectId;
  // Set once the file is attached to a resource, exam, answer or submission.
  // A file without a reference is removed after a day.
  refType?: FileRefType;
  refId?: ObjectId;
  originalName: string;
  // Decided from the content of the file, not from what the browser said.
  mime: string;
  ext: string;
  kind: FileKind;
  size: number;
  sha256: string;
  storageKey: string;
  createdAt: Date;
  attachedAt?: Date;
}

// What the browser gets back.
export interface ClassFileInfo {
  id: string;
  name: string;
  size: number;
  mime: string;
  kind: FileKind;
}