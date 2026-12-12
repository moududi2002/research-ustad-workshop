// src/data/fc-batch01/class-05/live-types.ts
//
// Typed views of `view.data` for the Class 05 plug-in activity kinds.
// Mirrors backend/src/fc-batch01/activities/kinds/{rank-poll,prompt-builder,group-form}.kind.ts.
// Activity 02 reuses the human-classifier kind (see class-04/live-types.ts).

import type { ActivityPublicView } from '../live/activity-types';

export interface Option {
  id: string;
  label: string;
}

/* ---------------- rank-poll (ice-breaker) */
export interface RankPollData {
  question: string;
  picks: number;
  items: { id: string; label: string; note?: string; points: number; firstPct: number; pickedPct: number }[];
  submissions: number;
}

/* ---------------- prompt-builder (Activity 01) */
export type PromptQuality = 'good' | 'weak' | 'risky';
export interface PromptBuilderData {
  scenario: string;
  slots: {
    id: string;
    label: string;
    hint: string;
    options: { id: string; text: string; pct: number; quality?: PromptQuality; why?: string }[];
    top: string | null;
  }[];
  classScore?: number;
  keyRevealed: boolean;
  submissions: number;
}

/* ---------------- group-form (Activity 03) */
interface FieldBase {
  id: string;
  label: string;
  hint?: string;
  section?: string;
}
export type GroupFormField =
  | (FieldBase & { type: 'text'; min: number; max: number; placeholder?: string; optional?: boolean })
  | (FieldBase & { type: 'link'; optional?: boolean; placeholder?: string })
  | (FieldBase & { type: 'choice'; options: Option[] })
  | (FieldBase & { type: 'multi'; options: Option[]; min: number });
export interface GroupFormData {
  intro: string;
  titleField: string;
  fields: GroupFormField[];
  entries: { id: string; values: Record<string, string>; createdAt: string }[];
  counts: Record<string, Record<string, number>>;
  submissions: number;
}

/* ---------------- typed accessors */
export const rankData = (v: ActivityPublicView | null | undefined) => (v?.kind === 'rank-poll' ? (v.data as RankPollData) : undefined);
export const promptData = (v: ActivityPublicView | null | undefined) =>
  v?.kind === 'prompt-builder' ? (v.data as PromptBuilderData) : undefined;
export const formData = (v: ActivityPublicView | null | undefined) => (v?.kind === 'group-form' ? (v.data as GroupFormData) : undefined);

export const splitMulti = (v: string | undefined) => (v ? v.split('|').filter(Boolean) : []);

/** Turn a DOI or link into a clickable URL. */
export function linkHref(v: string | undefined) {
  if (!v) return undefined;
  if (/^https?:\/\//i.test(v)) return v;
  if (/^10\.\d{4,9}\//.test(v)) return `https://doi.org/${v}`;
  return undefined;
}
