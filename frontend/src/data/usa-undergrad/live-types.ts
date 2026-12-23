// src/data/usa-undergrad/live-types.ts
//
// Typed views of `view.data` for the kinds used by the workshop. Mirrors
// backend/src/class/classroom-live/activities/kinds/{survey,card-wall}.kind.ts.

import type { ActivityPublicView } from '@/data/fc-batch01/live/activity-types';

export interface SurveyQuestion {
  id: string;
  label: string;
  options: { id: string; label: string; count: number; pct: number }[];
}
export interface SurveyData {
  questions: SurveyQuestion[];
  submissions: number;
  resultsHidden: boolean;
}

export interface WallCard {
  id: string;
  name: string;
  values: Record<string, string>;
  votes: number;
  answered: boolean;
  createdAt: string;
}
export interface CardWallData {
  prompt: string;
  fields: { id: string; label: string; max: number; placeholder?: string }[];
  maxCards: number;
  votes: boolean;
  cards: WallCard[];
  resultsHidden: boolean;
}

type View = ActivityPublicView | null | undefined;
export const surveyData = (v: View) => (v?.kind === 'survey' ? (v.data as SurveyData) : undefined);
export const wallData = (v: View) => (v?.kind === 'card-wall' ? (v.data as CardWallData) : undefined);
