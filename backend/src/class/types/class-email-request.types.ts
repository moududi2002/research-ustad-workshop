// backend/src/class/types/class-email-request.types.ts
//
// A student asks to change the email of their account. An Admin approves or
// rejects it; after approval the student proves the new address with a code
// sent there, and only then the email changes everywhere.
//
//   pending   -> waiting for an Admin
//   approved  -> Admin agreed, waiting for the code from the new address
//   done      -> changed everywhere
//   rejected  -> Admin said no (note says why)
//   cancelled -> the student withdrew it

import { ObjectId } from 'mongodb';

export type EmailRequestStatus = 'pending' | 'approved' | 'done' | 'rejected' | 'cancelled';

export interface ClassEmailRequest {
  _id: ObjectId;
  userId: ObjectId;
  studentId?: string;
  fullName: string;
  currentEmail: string;
  newEmail: string;
  newEmailNormalized: string;
  reason: string;
  status: EmailRequestStatus;

  note?: string;
  decidedById?: string;
  decidedByName?: string;
  decidedAt?: Date;

  // Code sent to the new address (after approval).
  codeHash?: string;
  codeExpiresAt?: Date;
  codeAttempts?: number;
  codeSentAt?: Date;

  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
