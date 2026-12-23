// src/data/fc-batch01/live/activity-types.ts
//
// Mirrors backend/src/fc-batch01/activities/activities.views.ts.

export type ActivityStatus = 'idle' | 'live' | 'ended';
export type FinerKey = 'F' | 'I' | 'N' | 'E' | 'R';
export type FinerChoice = 'yes' | 'no' | 'unsure';

export interface QuizItemView {
  id: string;
  text: string;
  hasResponses: boolean;
  percents: Record<string, number>;
  answer?: string;
  why?: string;
}

export interface FinerItemView {
  id: string;
  question: string;
  opened: boolean;
  submitted: number;
  tally: Record<FinerKey, Record<FinerChoice, number>>;
  reveal?: {
    expected: Record<FinerKey, { pass: boolean; why: string; depends?: boolean }>;
    verdict: string;
  };
}

export interface GoalCardView {
  id: string;
  name: string;
  values: Record<string, string>;
  createdAt: string;
}

export interface GapCardView extends GoalCardView {
  verified: boolean;
}

export interface GapModelAnswer {
  gap: string;
  type: string;
  evidence: string;
}

export interface LeaderRow {
  rank: number;
  name: string;
  score: number;
}

export interface DesignCardView extends GoalCardView {
  reviews: { count: number; score: number | null; checks: Record<string, number>; tips: string[] };
}

export interface DesignField {
  key: string;
  label: string;
  type: 'text' | 'choice' | 'multi';
  maxLength?: number;
  options?: string[];
  min?: number;
}

export interface SpeedItemView {
  id: string;
  text: string;
  options: string[];
  opened: boolean;
  answered: number;
  percents: Record<string, number>;
  answer?: number;
  why?: string;
}

/** Mirrors ActivitySettings in the backend (classroom-live/schemas/live.types.ts). */
export interface ActivitySettings {
  enabled: boolean;
  results: 'live' | 'after';
  approveFirst: boolean;
  teacherControl: boolean;
}

export interface ActivityPublicView {
  slug: string;
  kind:
    | 'quiz'
    | 'finer'
    | 'goal-card'
    | 'gap-matrix'
    | 'path-poll'
    | 'speed-quiz'
    | 'flaw-spot'
    | 'design-swap'
    | 'mind-meter'
    | 'human-classifier'
    | 'experiment-builder'
    | 'rank-poll'
    | 'prompt-builder'
    | 'group-form'
    | 'survey'
    | 'card-wall';
  title: string;
  status: ActivityStatus;
  currentIndex: number;
  accepting: boolean;
  durationSec: number;
  windowEndsAt: string | null;
  serverNow: string;
  revealed: string[];
  stats: { joined: number; submitted: number; pending: number };
  quiz?: { options: { id: string; label: string; hint: string }[]; items: QuizItemView[] };
  finer?: { items: FinerItemView[] };
  goal?: { fields: { key: string; label: string; maxLength: number }[]; cards: GoalCardView[] };
  gap?: {
    papers: { id: string; label: string }[];
    fields: { key: string; label: string; maxLength: number; evidence?: boolean }[];
    cards: GapCardView[];
    modelAnswer?: GapModelAnswer[];
  };
  path?: {
    steps: { id: string; label: string; options: { id: string; label: string }[]; percents: Record<string, number> }[];
    links: { step: number; from: string; to: string; share: number }[];
  };
  speed?: { current: number; items: SpeedItemView[]; leaderboard: LeaderRow[]; players: number };
  spot?: {
    lines: { id: string; text: string; flagged: number; reveal?: { flaw: string | null; why: string } }[];
    submissions: number;
  };
  design?: {
    phase: number;
    scenarios: { id: string; label: string; title: string }[];
    fields: DesignField[];
    checks: { id: string; label: string }[];
    cards: DesignCardView[];
    assigned?: { id: string; name: string; values: Record<string, string> } | null;
  };
  mine?: Record<string, Record<string, string>>;
  /** plug-in kinds (Class 04 on) — read it with the typed helpers in class-04/live-types.ts */
  data?: unknown;
  /** kinds with settings in Classroom Management only */
  settings?: ActivitySettings;
}

export interface ActivityAdminView extends ActivityPublicView {
  admin: {
    participants: number;
    quizCounts?: Record<string, Record<string, number>>;
    cards?: (GoalCardView & { hidden: boolean; verified?: boolean })[];
    leaderboard?: LeaderRow[];
    revealTargets?: { id: string; label: string }[];
  };
}

export const FINER_KEYS: FinerKey[] = ['F', 'I', 'N', 'E', 'R'];
export const FINER_WORDS: Record<FinerKey, string> = {
  F: 'Feasible',
  I: 'Interesting',
  N: 'Novel',
  E: 'Ethical',
  R: 'Relevant',
};
export const FINER_CHOICES: { id: FinerChoice; label: string }[] = [
  { id: 'yes', label: 'Yes' },
  { id: 'no', label: 'No' },
  { id: 'unsure', label: 'Unsure' },
];
