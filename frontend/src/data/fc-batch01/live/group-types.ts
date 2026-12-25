// src/data/fc-batch01/live/group-types.ts
//
// Views of the virtual groups. Same shapes as
// backend/src/class/classroom-live/groups/groups.views.ts.

import type { GapModelAnswer } from './activity-types';

export type GroupPhase = 'idle' | 'work' | 'vote' | 'ended';

export interface GroupField {
  key: string;
  label: string;
  maxLength: number;
  evidence?: boolean;
}

export interface GroupLobbyItem {
  id: string;
  number: number;
  name: string;
  count: number;
  /** 3, or 5 once the spare seats are open */
  seats: number;
  emojis: string[];
}

export interface GroupBoardItem {
  id: string;
  number: number;
  name: string;
  count: number;
  emojis: string[];
  filled: number;
  total: number;
  submitted: boolean;
}

export interface GroupCardView {
  id: string;
  number: number;
  name: string;
  values: Record<string, string>;
  verified: boolean;
  /** only once the activity has ended */
  votes?: number;
}

export interface GroupSharedView {
  slug: string;
  enabled: boolean;
  phase: GroupPhase;
  endsAt: string | null;
  durationSec: number;
  serverNow: string;
  size: number;
  max: number;
  fields: GroupField[];
  stats: { students: number; seated: number; groups: number; full: number; submitted: number; votes: number };
  lobby: GroupLobbyItem[];
  board: GroupBoardItem[];
  cards: GroupCardView[];
  modelAnswer?: GapModelAnswer[];
}

export interface GroupMessageView {
  id: string;
  code: string;
  text: string;
  at: string;
  system: boolean;
  hidden: boolean;
}

export interface GroupRoomView {
  id: string;
  number: number;
  name: string;
  namedBy: string | null;
  members: { code: string; emoji: string; paper: string }[];
  values: Record<string, string>;
  pen: string | null;
  penAt: string | null;
  submittedAt: string | null;
  submittedBy: string | null;
  verified: boolean;
}

export interface GroupStudentView {
  shared: GroupSharedView;
  login: boolean;
  allowed: boolean;
  me: { code: string; emoji: string; blocked: boolean; vote: string | null } | null;
  room: GroupRoomView | null;
  messages: GroupMessageView[];
}

export interface GroupPerson {
  id: string;
  code: string;
  emoji: string;
  fullName: string;
  studentId: string | null;
  blocked: boolean;
}

export interface GroupMonitorGroup {
  id: string;
  number: number;
  name: string;
  members: GroupPerson[];
  values: Record<string, string>;
  filled: number;
  submittedAt: string | null;
  hidden: boolean;
  verified: boolean;
  votes: number;
}

export interface GroupMonitorView {
  shared: GroupSharedView;
  groupCount: number;
  sealed: boolean;
  keyShown: boolean;
  groups: GroupMonitorGroup[];
  waiting: GroupPerson[];
}

export interface GroupMonitorMessage {
  id: string;
  code: string;
  fullName: string;
  text: string;
  at: string;
  system: boolean;
  hidden: boolean;
}
