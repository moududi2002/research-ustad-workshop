// backend/src/class/types/class-academic.types.ts
//
// Course -> Batch (a run of the course) -> Module (curriculum, per course)
//                                       -> Class session (per batch, inside a module)
// Enrollment = a student in a batch.

import { ObjectId } from 'mongodb';

export type CourseStatus = 'draft' | 'published' | 'archived';
export type BatchStatus = 'upcoming' | 'running' | 'completed';
export type SessionStatus = 'scheduled' | 'completed' | 'cancelled';
export type EnrollmentStatus =
  | 'active'
  | 'suspended'
  | 'completed'
  | 'dropped';
export type EnrollmentSource = 'manual' | 'sync' | 'auto' | 'program';

export interface ClassCourse {
  _id: ObjectId;
  title: string;
  slug: string;
  summary: string;
  description: string;
  status: CourseStatus;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassBatch {
  _id: ObjectId;
  courseId: ObjectId;
  name: string;
  // Short unique code, for example RFC-B01.
  code: string;
  status: BatchStatus;
  startDate?: Date;
  endDate?: Date;
  // 0 / missing = unlimited.
  capacity?: number;
  // New students who register through the Batch-01 wizard join
  // automatically.
  autoEnroll: boolean;
  // When set, everyone registered for this program (by email) joins the
  // batch automatically. See class-programs.config.ts.
  programKey?: string;
  // Students an admin removed: the program sync skips them, only an admin can
  // add them again (that clears the entry). canRejoin = the registration was
  // deleted too, so a registration made after `at` lets them in.
  removedStudents?: { userId: ObjectId; at: Date; canRejoin?: boolean }[];
  teacherIds: ObjectId[];
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassModuleDoc {
  _id: ObjectId;
  courseId: ObjectId;
  title: string;
  summary: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassSessionDoc {
  _id: ObjectId;
  courseId: ObjectId;
  batchId: ObjectId;
  moduleId: ObjectId;
  title: string;
  summary: string;
  order: number;
  startsAt?: Date;
  durationMinutes?: number;
  // Live class link. Students only get it while the join window is open.
  meetingUrl?: string;
  meetingPasscode?: string;
  teacherIds: ObjectId[];
  status: SessionStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassEnrollment {
  _id: ObjectId;
  batchId: ObjectId;
  courseId: ObjectId;
  userId: ObjectId;
  // Denormalised for quick lookups / reports.
  studentId?: string;
  status: EnrollmentStatus;
  source: EnrollmentSource;
  enrolledBy?: string;
  enrolledAt: Date;
  updatedAt: Date;
}

export type ResourceType = 'youtube' | 'link' | 'note' | 'file' | 'mux';
export type MuxState = 'uploading' | 'processing' | 'ready' | 'errored';
export type ResourceStatus = 'draft' | 'published';

// Who may see a published resource. Missing = everybody.
export type ResourceAudience = 'all' | 'students' | 'teachers';

export interface ResourceComment {
  id: string;
  userId: string;
  name: string;
  role: 'admin' | 'super_admin' | 'teacher';
  text: string;
  at: Date;
}

export interface ClassResource {
  _id: ObjectId;
  courseId: ObjectId;
  batchId: ObjectId;
  // Optional: attach to one class (for example its recording).
  sessionId?: ObjectId;
  title: string;
  description: string;
  type: ResourceType;
  // youtube: only the 11 character video id is stored
  videoId?: string;
  // link: https URL
  url?: string;
  // note: plain text
  body?: string;
  // file: an uploaded file (see class_files)
  fileId?: ObjectId;
  // An Admin's note (.md or .pdf) for the teachers of this class only.
  // Never sent to students.
  instructionFileId?: ObjectId;
  // Published resources only: students, teachers or both (missing = both).
  audience?: ResourceAudience;
  // The class presentation (link or file) an Admin sets for the teachers of
  // one class. Always for teachers only; the teacher cannot change it.
  isPresentation?: boolean;
  // A teacher's remarks on an Admin's resource (never shown to students).
  comments?: ResourceComment[];
  // mux: a private video stored at Mux (signed playback only)
  muxUploadId?: string;
  muxAssetId?: string;
  muxPlaybackId?: string;
  muxStatus?: MuxState;
  muxDuration?: number;
  muxError?: string;
  status: ResourceStatus;
  // Students see it only from this time (optional).
  releaseAt?: Date;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}