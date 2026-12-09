// backend/src/class/types/class-certificate.types.ts
//
// LMS certificates. Only the record is stored — the PDF is drawn again every
// time somebody opens or downloads it, so no PDF is ever saved.

import { ObjectId } from 'mongodb';

export type CertificateStatus = 'issued' | 'revoked';

export type DeliveryStatus =
  | 'queued'
  | 'sending'
  | 'sent'
  | 'failed'
  | 'skipped';

export interface ClassCertificate {
  _id: ObjectId;

  // Public ID, printed on the PDF and used for QR / verification.
  certificateId: string;

  batchId: ObjectId;
  courseId: ObjectId;
  userId: ObjectId;
  studentId?: string;

  // A copy of the details at issue time, so the certificate never changes
  // when the profile changes later.
  fullName: string;
  email: string;
  phone?: string;
  universityName?: string;
  department?: string;
  courseTitle: string;
  batchName: string;
  // YYYY-MM-DD (Bangladesh date).
  completionDate: string;

  status: CertificateStatus;
  revokedAt?: Date;
  revokedBy?: string;
  revokeReason?: string;

  // Email (no PDF attached) and SMS delivery.
  emailStatus: DeliveryStatus;
  emailAttempts: number;
  emailError?: string;
  emailStartedAt?: Date;
  emailSentAt?: Date;

  smsStatus: DeliveryStatus;
  smsAttempts: number;
  smsError?: string;
  smsStartedAt?: Date;
  smsSentAt?: Date;

  issuedBy: string;
  issuedByName: string;
  createdAt: Date;
  updatedAt: Date;
}