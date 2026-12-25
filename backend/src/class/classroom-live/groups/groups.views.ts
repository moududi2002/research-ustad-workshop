// backend/src/class/classroom-live/groups/groups.views.ts
//
// What the group activity sends out. Only GroupMonitorView (instructor)
// holds real names. Frontend copy: src/data/fc-batch01/live/group-types.ts.

import type { GapMatrixDefinition } from '../activities/activities.definition';
import type { GroupPhase } from '../schemas/live.types';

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
  fields: GapMatrixDefinition['fields'];
  stats: { students: number; seated: number; groups: number; full: number; submitted: number; votes: number };
  lobby: GroupLobbyItem[];
  board: GroupBoardItem[];
  cards: GroupCardView[];
  modelAnswer?: GapMatrixDefinition['modelAnswer'];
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
  /** enrolled in this course (or staff) */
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

export interface GroupMonitorView {
  shared: GroupSharedView;
  groupCount: number;
  sealed: boolean;
  keyShown: boolean;
  groups: {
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
  }[];
  waiting: GroupPerson[];
}
