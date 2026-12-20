
// backend/src/course/batch-02/types/batch-02-settings.interface.ts

import { ObjectId } from 'mongodb';

export interface Batch02Settings {
  _id?: ObjectId;

  courseId: string;

  courseName: string;

  batchName: string;

  registrationEnabled: boolean;

  earlyBirdFee: number;

  regularFee: number;

  currency: string;

  // Registration opens at this time (Batch-02 onwards).
  registrationOpensAt?: Date;

  earlyBirdEndsAt: Date;

  registrationClosesAt: Date;

  courseStartAt: Date;

  timezone: string;

  createdAt: Date;

  updatedAt: Date;
}
