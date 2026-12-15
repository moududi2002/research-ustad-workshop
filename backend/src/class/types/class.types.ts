// backend/src/class/types/class.types.ts

import { ObjectId } from 'mongodb';
import { ClassRole } from '../config/class.constants';

export interface ClassUser {
  _id: ObjectId;

  role: ClassRole;
  fullName: string;

  email: string;
  emailNormalized: string;

  phone?: string;

  // Students only: the unified Student ID (for example RU-2412-0001).
  studentId?: string;
  batchRegistrationId?: ObjectId;

  // Older IDs of the same person (workshop / course registration IDs).
  // They still work for lookup and login.
  legacyStudentIds?: string[];

  passwordHash: string;

  // Staff: link to the public profile (the team page of the main site).
  // Students see it when they click a teacher's name.
  profileUrl?: string;
  // Staff added from the team page: the member's _id on the main site.
  teamMemberId?: string;

  // Optional short name the person chose (shown next to the real name).
  nickname?: string;
  // Students may change their full name this many more times (missing = 1).
  // An Admin can give one more; the student is not told that this is possible.
  nameChangesLeft?: number;
  // Photo from the main site (team page). Used until the person uploads one.
  photoUrl?: string;
  // Set when the person uploaded their own photo (its version number).
  avatarV?: number;
  // True once the team photo was looked up for an older account.
  photoChecked?: boolean;

  // Admin / Teacher only. Missing = the role's default permissions.
  permissions?: string[];

  // True after an admin created the account or reset the password.
  mustChangePassword?: boolean;

  status: 'active' | 'disabled';

  // Bump to sign the user out everywhere.
  tokenVersion: number;

  failedLogins: number;
  lockedUntil?: Date;
  lastLoginAt?: Date;

  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassOtp {
  _id?: ObjectId;
  studentId: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  sentAt: Date;
  windowStart: Date;
  sendCount: number;
}

export interface ClassPasswordReset {
  _id?: ObjectId;
  userId: ObjectId;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  sentAt: Date;
  windowStart: Date;
  sendCount: number;
}

export interface ClassAuditLog {
  _id?: ObjectId;
  action: string;
  actorId?: string;
  actorName?: string;
  actorRole?: string;
  targetType?: string;
  targetId?: string;
  targetLabel?: string;
  meta?: Record<string, unknown>;
  ip?: string;
  createdAt: Date;
}

// What the rest of the app sees after authentication.
export interface ClassSessionUser {
  id: string;
  role: ClassRole;
  fullName: string;
  email: string;
  studentId?: string;
  permissions: string[];
  mustChangePassword: boolean;
  // The login session of this request (missing for tokens made before sessions were tracked).
  sessionId?: string;
}