// backend/src/class/types/class-student-registry.types.ts
//
// One record per person (by email). It holds the unified Student ID and
// links every registration (workshop, course ...) made with that email.

import { ObjectId } from 'mongodb';

export interface ClassStudentProgramEntry {
  // Program key, for example "workshop-01" (see class-programs.config.ts).
  key: string;
  // The ID that registration got when it was made (RU-WS01-0001 ...).
  registrationId: string;
  at: Date;
  // The source record: the Batch-01 registration _id (hex). Used to keep
  // payments and receipts linked to the student account.
  refId?: string;
}

export interface ClassStudentRecord {
  _id: ObjectId;

  // Unified ID, for example RU-2412-0001.
  studentId: string;

  email: string;
  emailNormalized: string;

  fullName: string;
  phone?: string;
  university?: string;
  department?: string;
  academicStatus?: string;

  // Older registration IDs of the same person. They still work for login
  // and for the registration lookup.
  aliases: string[];
  programs: ClassStudentProgramEntry[];

  createdAt: Date;
  // Profile fields the student changed in the LMS: the registry sync keeps
  // these and never takes older values from the registration forms again.
  selfEdited?: string[];
  updatedAt: Date;
}

export interface ClassCounter {
  _id: string;
  seq: number;
}

export interface ClassStudentSyncResult {
  total: number;
  created: number;
  updated: number;
  migrated: number;
  at: Date;
}