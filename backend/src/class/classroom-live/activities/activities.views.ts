// backend/src/class/classroom-live/activities/activities.views.ts

import type { ActivitySettings, ActivityStatus } from '../schemas/live.types';
import type { FinerChoice, FinerKey } from './activities.definition';
import type { PluginKind } from './kinds';

export interface QuizItemView {
  id: string;
  text: string;
  hasResponses: boolean;
  /** optionId → whole-number percentage */
  percents: Record<string, number>;
  /** only after the presenter reveals this item */
  answer?: string;
  why?: string;
}

export interface FinerItemView {
  id: string;
  question: string;
  opened: boolean;
  submitted: number;
  /** counts per letter — the FINER board shows them on the slide */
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
  /** instructor marked the evidence as checked */
  verified: boolean;
}

export interface LeaderRow {
  rank: number;
  name: string;
  score: number;
}

export interface DesignCardView extends GoalCardView {
  reviews: { count: number; score: number | null; checks: Record<string, number>; tips: string[] };
}

export interface ActivityPublicView {
  slug: string;
  kind: 'quiz' | 'finer' | 'goal-card' | 'gap-matrix' | 'path-poll' | 'speed-quiz' | 'flaw-spot' | 'design-swap' | PluginKind;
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
    /** only after the presenter reveals the answer key */
    modelAnswer?: { gap: string; type: string; evidence: string }[];
  };
  path?: {
    steps: { id: string; label: string; options: { id: string; label: string }[]; percents: Record<string, number> }[];
    /** share of all submissions that went from option `from` (step i) to `to` (step i+1) */
    links: { step: number; from: string; to: string; share: number }[];
  };
  speed?: {
    current: number;
    items: {
      id: string;
      text: string;
      options: string[];
      opened: boolean;
      answered: number;
      percents: Record<string, number>;
      answer?: number;
      why?: string;
    }[];
    leaderboard: LeaderRow[];
    players: number;
  };
  spot?: {
    lines: { id: string; text: string; flagged: number; reveal?: { flaw: string | null; why: string } }[];
    submissions: number;
  };
  design?: {
    phase: number;
    scenarios: { id: string; label: string; title: string }[];
    fields: { key: string; label: string; type: 'text' | 'choice' | 'multi'; maxLength?: number; options?: string[]; min?: number }[];
    checks: { id: string; label: string }[];
    cards: DesignCardView[];
    /** only for the asking phone, during the swap */
    assigned?: { id: string; name: string; values: Record<string, string> } | null;
  };
  /** plug-in kinds (Class 04 on): kind-specific data, typed per kind */
  data?: unknown;
  /** kinds with settings in Classroom Management only */
  settings?: ActivitySettings;
  /** this browser's own answers (only with clientToken) */
  mine?: Record<string, Record<string, string>>;
}

export interface ActivityAdminView extends ActivityPublicView {
  admin: {
    participants: number;
    quizCounts?: Record<string, Record<string, number>>;
    cards?: (GoalCardView & { hidden: boolean; verified?: boolean })[];
    leaderboard?: LeaderRow[];
    /** plug-in kinds: what the presenter can reveal */
    revealTargets?: { id: string; label: string }[];
  };
}

export { toPercents } from './percents';
