// src/data/fc-batch01/live/types.ts
//
// Mirrors backend/src/fc-batch01/icebreaker/icebreaker.views.ts.
// Public views carry percentages only; counts exist only in the admin view.

export type IcebreakerStatus = 'idle' | 'live' | 'ended';

export interface IcebreakerQuestionView {
  id: string;
  type: 'single' | 'text';
  label: string;
  prompt: string;
  visual: 'boxes' | 'bars' | 'cloud';
  options?: { id: string; label: string }[];
  maxLength?: number;
}

export interface ChoiceResult {
  kind: 'choice';
  hasResponses: boolean;
  percents: Record<string, number>;
}

export interface TextResult {
  kind: 'text';
  hasResponses: boolean;
  words: { text: string; weight: number }[];
}

export type QuestionResult = ChoiceResult | TextResult;

export interface IcebreakerPublicView {
  slug: string;
  title: string;
  status: IcebreakerStatus;
  currentIndex: number;
  accepting: boolean;
  durationSec: number;
  questionStartedAt: string | null;
  questionEndsAt: string | null;
  serverNow: string;
  questions: IcebreakerQuestionView[];
  results: Record<string, QuestionResult>;
  answered?: string[];
}

export interface IcebreakerAdminView extends IcebreakerPublicView {
  admin: {
    totals: Record<string, number>;
    counts: Record<string, Record<string, number>>;
    texts: Record<string, { id: string; text: string; hidden: boolean; createdAt: string }[]>;
    wordCounts: Record<string, { text: string; count: number }[]>;
  };
}
