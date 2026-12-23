
// backend/src/course/usa-undergrad/types/usa-undergrad-settings.interface.ts

import { ObjectId } from 'mongodb';

export interface UsaUndergradSettings {
  _id?: ObjectId;

  courseId: string;

  courseName: string;

  batchName: string;

  registrationEnabled: boolean;

  earlyBirdFee: number;

  regularFee: number;

  currency: string;

  // null = not announced yet.
  registrationOpensAt: Date | null;

  earlyBirdEndsAt: Date | null;

  registrationClosesAt: Date | null;

  courseStartAt: Date | null;

  timezone: string;

  createdAt: Date;

  updatedAt: Date;
}
