// backend/src/class/classroom-live/activities/kinds/kind-handler.ts
//
// Plug-in contract for live-activity kinds (used from Class 04 on).
//
// Each kind lives in its own file and owns everything kind-specific:
// how many presenter steps it has, what the presenter can reveal, how a
// phone's payload is validated and what the slide/phone view contains.
// ActivitiesService only orchestrates (sessions, timers, sockets,
// storage) and delegates to the handler — no kind-specific branches.

import { BadRequestException } from '@nestjs/common';

/** Minimal shape every definition handled by a plug-in shares. */
export interface KindDefinitionBase {
  kind: string;
  slug: string;
  title: string;
  defaultDurationSec: number;
}

/** A stored response as handlers see it. */
export interface KindResponse {
  id: string;
  itemId: string;
  clientToken: string;
  payload: Record<string, string>;
  hidden: boolean;
  createdAt: string;
}

export interface KindSessionState {
  status: 'idle' | 'live' | 'ended';
  currentIndex: number;
  windowStartedAt: Date | null;
  durationSec: number;
}

/** Shown in the admin panel so the instructor can hide a submission. */
export interface KindAdminCard {
  id: string;
  name: string;
  values: Record<string, string>;
  createdAt: string;
  hidden: boolean;
}

export interface KindViewResult {
  /** kind-specific data sent to slides and phones as `view.data` */
  data: unknown;
  /** number shown as "Submitted" */
  submitted: number;
  /** optional moderation list for the admin panel */
  cards?: KindAdminCard[];
}

export interface KindHandler<D extends KindDefinitionBase> {
  kind: D['kind'];
  /** presenter steps ("Next" moves through them); default 1 */
  steps?(def: D): number;
  /** ids the presenter may reveal, with admin-panel labels; [] = nothing */
  revealTargets(def: D): { id: string; label: string }[];
  /** validate + normalise one phone submission */
  validate(ctx: {
    def: D;
    session: KindSessionState;
    itemId: string;
    raw: Record<string, unknown>;
  }): Record<string, string>;
  /** has the settings of Classroom Management (on/off, results, approval …) */
  configurable?: boolean;
  /** the presenter may also reveal single responses (e.g. "answered") */
  revealsResponses?: boolean;
  /** is this item a card that can wait for approval? */
  isCard?(itemId: string): boolean;
  /** id of the response this item votes for, or null */
  voteTarget?(itemId: string): string | null;
  /** public data while the results are held back */
  hideResults?(data: unknown): unknown;
  /** build the public data from all responses */
  view(ctx: { def: D; session: KindSessionState; responses: KindResponse[]; revealed: string[] }): KindViewResult;
}

/* ------------------------------------------------------------------ */
/* Small helpers shared by handlers                                     */
/* ------------------------------------------------------------------ */

export const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

export function requireText(raw: Record<string, unknown>, key: string, label: string, min: number, max: number) {
  const v = clean(raw[key]);
  if (v.length < min) throw new BadRequestException(`Please answer: ${label}`);
  if (v.length > max) throw new BadRequestException(`Please shorten: ${label} (max ${max})`);
  return v;
}

export function requireChoice(raw: Record<string, unknown>, key: string, label: string, allowed: string[]) {
  const v = clean(raw[key]);
  if (!allowed.includes(v)) throw new BadRequestException(`Please choose: ${label}`);
  return v;
}

/** '|'-separated multi-select, kept in definition order. */
export function requireMulti(raw: Record<string, unknown>, key: string, label: string, allowed: string[], min = 1) {
  const picked = new Set(clean(raw[key]).split('|').map((x) => x.trim()));
  const out = allowed.filter((a) => picked.has(a));
  if (out.length < min) throw new BadRequestException(`Please pick at least ${min}: ${label}`);
  return out.join('|');
}

export const splitMulti = (v: string | undefined) => (v ? v.split('|').filter(Boolean) : []);

export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

export const round3 = (x: number) => Math.round(x * 1000) / 1000;

/** Accuracy, precision, recall and F1 from a confusion matrix (positive class first). */
export function metrics(m: { tp: number; fp: number; fn: number; tn: number }) {
  const total = m.tp + m.fp + m.fn + m.tn;
  const precision = m.tp + m.fp ? m.tp / (m.tp + m.fp) : 0;
  const recall = m.tp + m.fn ? m.tp / (m.tp + m.fn) : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return {
    accuracy: round3(total ? (m.tp + m.tn) / total : 0),
    precision: round3(precision),
    recall: round3(recall),
    f1: round3(f1),
  };
}
