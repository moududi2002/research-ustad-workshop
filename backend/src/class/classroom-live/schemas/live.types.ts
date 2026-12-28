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

/** Set per activity in Classroom Management. */
export interface ActivitySettings {
  /** off: phones cannot answer, the slide works without live answers */
  enabled: boolean;
  /** live: results move while phones answer · after: shown when time is up */
  results: 'live' | 'after';
  /** cards stay hidden until an admin (or an allowed teacher) shows them */
  approveFirst: boolean;
  /** teacher may also stop, end, restart the timer and hide cards */
  teacherControl: boolean;
}

export const DEFAULT_ACTIVITY_SETTINGS: ActivitySettings = {
  enabled: true,
  results: 'live',
  approveFirst: false,
  teacherControl: false,
};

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
  /** missing = defaults */
  settings?: Partial<ActivitySettings>;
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

/** Deck settings of one classroom course (Classroom Management). */
export interface DeckSettings {
  /** ids of slides that are skipped */
  hiddenSlides: string[];
  /** calm: no slide animations (slow projector or shared screen) */
  motion: 'full' | 'calm';
  /** planned minutes against the time spent, next to the slide number */
  slideTimer: boolean;
  /** students get the PDF once the class is over */
  studentPdf: boolean;
}

export const DEFAULT_DECK_SETTINGS: DeckSettings = {
  hiddenSlides: [],
  motion: 'full',
  slideTimer: true,
  studentPdf: true,
};

export interface DeckSettingsDoc extends Timestamps, Partial<DeckSettings> {
  _id?: ObjectId;
  courseKey: string;
}

/* ---------------- Virtual groups (./groups) */

/** idle → work (join, chat, write) → vote → ended */
export type GroupPhase = 'idle' | 'work' | 'vote' | 'ended';

export interface GroupSessionDoc extends Timestamps {
  _id?: ObjectId;
  slug: string;
  /** off: the slide and the phones use the simple one-form activity */
  enabled: boolean;
  phase: GroupPhase;
  durationSec: number;
  endsAt: Date | null;
  /** at most this many groups are opened */
  groupCount: number;
  /** small groups were merged: no new empty groups any more */
  sealed: boolean;
  /** instructor's answer key is shown on the phones */
  keyShown: boolean;
  /** open in the LMS after the class: one final answer per group until dueAt */
  homework?: { openedAt: Date; dueAt: Date } | null;
}

/** What a group had submitted in the live class, kept when homework opens. */
export type GroupClassAnswer = Pick<GroupDoc, 'name' | 'values' | 'submittedAt' | 'submittedBy' | 'verified'>;

export interface GroupDoc extends Timestamps {
  _id?: ObjectId;
  sessionSlug: string;
  number: number;
  name: string;
  /** code name of the member who named the group */
  namedBy: string | null;
  values: Record<string, string>;
  /** code name of the member who is writing */
  pen: string | null;
  penAt: Date | null;
  submittedAt: Date | null;
  submittedBy: string | null;
  hidden: boolean;
  verified: boolean;
  classAnswer?: GroupClassAnswer | null;
}

/** One student in one group activity. The real user stays on the server. */
export interface GroupMemberDoc extends Timestamps {
  _id?: ObjectId;
  sessionSlug: string;
  userId: string;
  fullName: string;
  studentId: string | null;
  /** code name shown to the others, e.g. "Curious Owl" */
  code: string;
  emoji: string;
  groupId: string | null;
  seat: number | null;
  /** group id this student voted for */
  vote: string | null;
  blocked: boolean;
  /** was in this group in the live class: stays in it for the homework */
  fixed?: boolean;
  /** vote of the live class, kept when homework opens */
  classVote?: string | null;
}

export interface GroupMessageDoc extends Timestamps {
  _id?: ObjectId;
  sessionSlug: string;
  groupId: string;
  /** null: a system line ("Curious Owl joined") */
  userId: string | null;
  code: string;
  text: string;
  hidden: boolean;
}

export const LIVE_COLLECTIONS = {
  groupSessions: 'classroom_live_group_sessions',
  groups: 'classroom_live_groups',
  groupMembers: 'classroom_live_group_members',
  groupMessages: 'classroom_live_group_messages',
  deckSettings: 'classroom_live_deck_settings',
  icebreakerSessions: 'classroom_live_icebreaker_sessions',
  icebreakerResponses: 'classroom_live_icebreaker_responses',
  activitySessions: 'classroom_live_activity_sessions',
  activityParticipants: 'classroom_live_activity_participants',
  activityResponses: 'classroom_live_activity_responses',
} as const;
