// backend/src/class/types/class-engage.types.ts
//
// Attendance and notices.

import { ObjectId } from 'mongodb';

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'present',
  'late',
  'absent',
  'excused',
];

// One row per student per class.
export interface ClassAttendance {
  _id: ObjectId;
  sessionId: ObjectId;
  batchId: ObjectId;
  userId: ObjectId;
  status: AttendanceStatus;
  markedBy: string;
  markedAt: Date;
}

export type NoticeStatus = 'draft' | 'published';

export interface ClassNotice {
  _id: ObjectId;
  // null = for every batch (only Admin / Super Admin can write these).
  batchId: ObjectId | null;
  title: string;
  body: string;
  pinned: boolean;
  status: NoticeStatus;
  // Show to students from this time (optional).
  publishAt?: Date;
  createdBy: string;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}