// backend/src/class/types/class-outreach.types.ts
//
// Mail & SMS (outreach): an Admin writes one message, picks students (by
// course / batch, by hand, or pasted), and every person gets their own copy
// with {{name}}, {{student_id}} ... filled in.
//
//   campaign  : one send (the message, who wrote it, counts)
//   delivery  : one row per person and channel (queued -> sent / failed)
//   template  : a saved message that can be used again

import { ObjectId } from 'mongodb';

export type OutreachChannel = 'email' | 'sms';

export type OutreachCampaignStatus = 'scheduled' | 'sending' | 'done' | 'cancelled';

export type OutreachDeliveryStatus =
  | 'queued'
  | 'sending'
  | 'sent'
  | 'failed'
  | 'skipped'
  | 'cancelled';

// Values a message can use. Keys are the {{variables}}.
export interface OutreachVars {
  name: string;
  first_name: string;
  email: string;
  phone: string;
  student_id: string;
  registration_id: string;
  university: string;
  department: string;
  course: string;
  batch: string;
}

export const OUTREACH_VARIABLES: { key: keyof OutreachVars; label: string; sample: string }[] = [
  { key: 'name', label: 'Full name', sample: 'Abdullah Al Mamun' },
  { key: 'first_name', label: 'First name', sample: 'Abdullah' },
  { key: 'student_id', label: 'Student ID', sample: 'RU-2412-0001' },
  { key: 'registration_id', label: 'Registration ID', sample: 'RU-RFC26-0001' },
  { key: 'email', label: 'Email', sample: 'student@example.com' },
  { key: 'phone', label: 'Phone', sample: '01700000000' },
  { key: 'university', label: 'University', sample: 'University of Dhaka' },
  { key: 'department', label: 'Department', sample: 'Pharmacy' },
  { key: 'course', label: 'Course', sample: 'Research Foundation Course' },
  { key: 'batch', label: 'Batch', sample: 'Batch 01' },
];

export interface OutreachCta {
  label: string;
  url: string;
}

export interface ClassOutreachCampaign {
  _id: ObjectId;
  channel: OutreachChannel;
  // Email only.
  subject?: string;
  preheader?: string;
  cta?: OutreachCta;
  // Email: cleaned HTML. SMS: plain text.
  body: string;
  // Who it went to, in words ("Research Foundation Course · RFC-B01").
  audienceLabel: string;
  status: OutreachCampaignStatus;
  sendAt: Date;

  total: number;
  sent: number;
  failed: number;
  skipped: number;
  cancelled: number;

  // SMS only: parts per message (for the cost estimate).
  smsParts?: number;

  createdById: string;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
  finishedAt?: Date;
}

export interface ClassOutreachDelivery {
  _id: ObjectId;
  campaignId: ObjectId;
  channel: OutreachChannel;
  // LMS account (missing for a manually typed person).
  userId?: ObjectId;
  // Email address or normalized phone number ('' when skipped).
  to: string;
  vars: OutreachVars;
  status: OutreachDeliveryStatus;
  notBefore: Date;
  attempts: number;
  error?: string;
  startedAt?: Date;
  sentAt?: Date;
  // The extra copy sent to the Admin who wrote it.
  isCopy?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassOutreachTemplate {
  _id: ObjectId;
  name: string;
  channel: OutreachChannel;
  subject?: string;
  preheader?: string;
  cta?: OutreachCta;
  body: string;
  createdById: string;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}
