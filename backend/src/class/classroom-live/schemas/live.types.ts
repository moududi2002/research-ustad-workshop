// backend/src/class/classroom-live/schemas/live.types.ts
//
// Documents of the live classroom (ice-breakers and activities), stored with
// the MongoDB driver in the LMS database. Same fields as the old
// classroom-backend (Mongoose) schemas; only the collection names differ.

import type { ObjectId } from 'mongodb';

export type LiveStatus = 'idle' | 'live' | 'ended';
export type IcebreakerStatus = LiveStatus;
export type ActivityStatus = LiveStatus;

interface Timestamps {
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IcebreakerSessionDoc extends Timestamps {
  _id?: ObjectId;
  slug: string;
  status: IcebreakerStatus;
  /** Index of the question students currently see (-1 before start). */
  currentIndex: number;
  durationSec: number;
  questionStartedAt: Date | null;
  questionEndsAt: Date | null;
}

export interface IcebreakerResponseDoc extends Timestamps {
  _id?: ObjectId;
  sessionSlug: string;
  questionId: string;
  /** Random id kept in the student's browser (one answer per question). */
  clientToken: string;
  /** SHA256(IP + UA + salt) — audits only, no PII. */
  deviceHash: string;
  optionId: string | null;
  text: string | null;
  hidden: boolean;
}

export interface ActivitySessionDoc extends Timestamps {
  _id?: ObjectId;
  slug: string;
  status: ActivityStatus;
  currentIndex: number;
  durationSec: number;
  windowStartedAt: Date | null;
  windowEndsAt: Date | null;
  /** Item ids whose correct answer has been revealed to everyone. */
  revealed: string[];
}

export interface ActivityParticipantDoc extends Timestamps {
  _id?: ObjectId;
  sessionSlug: string;
  clientToken: string;
}

export interface ActivityResponseDoc extends Timestamps {
  _id?: ObjectId;
  sessionSlug: string;
  itemId: string;
  clientToken: string;
  deviceHash: string;
  payload: Record<string, string>;
  hidden: boolean;
}

export const LIVE_COLLECTIONS = {
  icebreakerSessions: 'classroom_live_icebreaker_sessions',
  icebreakerResponses: 'classroom_live_icebreaker_responses',
  activitySessions: 'classroom_live_activity_sessions',
  activityParticipants: 'classroom_live_activity_participants',
  activityResponses: 'classroom_live_activity_responses',
} as const;
