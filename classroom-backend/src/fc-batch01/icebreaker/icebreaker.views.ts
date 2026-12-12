// backend/src/fc-batch01/icebreaker/icebreaker.views.ts
//
// View shapes sent to clients, plus pure helpers (percentages, word cloud).
// Public views never contain raw counts — only percentages and relative
// word weights. Counts are only in the admin view.

import type {
  IcebreakerQuestion,
  IcebreakerQuestionType,
} from './icebreaker.definition';
import type { IcebreakerStatus } from './schemas/icebreaker-session.schema';

export interface IcebreakerQuestionView {
  id: string;
  type: IcebreakerQuestionType;
  label: string;
  prompt: string;
  visual: IcebreakerQuestion['visual'];
  options?: { id: string; label: string }[];
  maxLength?: number;
}

export interface ChoiceResultPublic {
  kind: 'choice';
  hasResponses: boolean;
  /** optionId → whole-number percentage (sums to 100 when hasResponses) */
  percents: Record<string, number>;
}

export interface TextResultPublic {
  kind: 'text';
  hasResponses: boolean;
  /** weight is 0…1 relative to the most frequent word */
  words: { text: string; weight: number }[];
}

export type QuestionResultPublic = ChoiceResultPublic | TextResultPublic;

export interface IcebreakerPublicView {
  slug: string;
  title: string;
  status: IcebreakerStatus;
  currentIndex: number;
  accepting: boolean;
  durationSec: number;
  questionStartedAt: string | null;
  questionEndsAt: string | null;
  /** lets clients correct for clock skew when showing the countdown */
  serverNow: string;
  questions: IcebreakerQuestionView[];
  /** only for questions that have been opened */
  results: Record<string, QuestionResultPublic>;
  /** filled only when a clientToken is supplied */
  answered?: string[];
}

export interface IcebreakerAdminView extends IcebreakerPublicView {
  admin: {
    totals: Record<string, number>;
    counts: Record<string, Record<string, number>>;
    texts: Record<
      string,
      { id: string; text: string; hidden: boolean; createdAt: string }[]
    >;
    wordCounts: Record<string, { text: string; count: number }[]>;
  };
}

/* ------------------------------------------------------------------ */
/* Percentages — largest-remainder so they always add up to 100        */
/* ------------------------------------------------------------------ */

export function toPercents(
  optionIds: string[],
  counts: Record<string, number>,
): Record<string, number> {
  const total = optionIds.reduce((s, id) => s + (counts[id] ?? 0), 0);
  const out: Record<string, number> = {};
  if (total === 0) {
    for (const id of optionIds) out[id] = 0;
    return out;
  }

  const raw = optionIds.map((id) => {
    const exact = ((counts[id] ?? 0) * 100) / total;
    return { id, floor: Math.floor(exact), rem: exact - Math.floor(exact) };
  });

  let left = 100 - raw.reduce((s, r) => s + r.floor, 0);
  for (const r of raw) out[r.id] = r.floor;
  for (const r of [...raw].sort((a, b) => b.rem - a.rem)) {
    if (left <= 0) break;
    out[r.id] += 1;
    left -= 1;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Word cloud                                                          */
/* ------------------------------------------------------------------ */

const STOPWORDS = new Set(
  `a about above after again against all also am an and any are as at be because been before being
  below between both but by can could did do does doing down during each few for from further had has
  have having he her here hers herself him himself his how i if in into is it its itself just let me
  more most my myself no nor not now of off on once only or other our ours ourselves out over own
  same she should so some such than that the their theirs them themselves then there these they this
  those through to too under until up very was we were what when where which while who whom why will
  with would you your yours yourself yourselves want wanted like would could solve solving problem
  problems through research real world using use make making want help people thing things one
  get many much way also e.g etc`
    .split(/\s+/)
    .filter(Boolean),
);

/** Splits free-text answers into words (English & Bangla) and counts them. */
export function countWords(texts: string[]): { text: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const t of texts) {
    // one vote per word per answer, so a repeated word can't dominate
    const seen = new Set<string>();
    const raw = t.match(/[\p{L}\p{M}\p{N}]+(?:[-'][\p{L}\p{M}\p{N}]+)*/gu) ?? [];
    for (const original of raw) {
      // keep short acronyms such as AI, ML, IoT as they were typed
      if (/^[A-Z][A-Za-z]?[A-Z]$|^[A-Z]{2,6}$/.test(original)) {
        const key = original.toUpperCase() === 'IOT' ? 'IoT' : original.toUpperCase();
        if (!seen.has(key)) {
          seen.add(key);
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        continue;
      }
      const w = original.toLowerCase();
      const isLatin = /^[a-z0-9'-]+$/.test(w);
      if (isLatin && (w.length < 3 || STOPWORDS.has(w))) continue;
      if (!isLatin && w.length < 2) continue;
      if (/^\d+$/.test(w)) continue;
      if (seen.has(w)) continue;
      seen.add(w);
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([text, count]) => ({ text, count }))
    .sort((a, b) => b.count - a.count || a.text.localeCompare(b.text));
}

export function toCloud(
  wordCounts: { text: string; count: number }[],
  limit = 60,
): { text: string; weight: number }[] {
  const top = wordCounts.slice(0, limit);
  const max = top[0]?.count ?? 1;
  return top.map((w) => ({
    text: w.text,
    weight: Math.round((w.count / max) * 100) / 100,
  }));
}
