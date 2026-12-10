// backend/src/class/types/class-login-session.types.ts

import { ObjectId } from 'mongodb';

// One row per login (per browser / device). The token carries its id, so a
// session can be ended from another device.
export interface ClassLoginSession {
  _id: ObjectId;
  userId: ObjectId;
  // The user's tokenVersion when it was made: a password change ends the rest.
  tv: number;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  ip: string;
  userAgent: string;
  browser: string;
  os: string;
  kind: 'desktop' | 'mobile' | 'tablet' | 'unknown';
}