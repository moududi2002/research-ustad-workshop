// src/data/fc-batch01/class-02/slide-types.ts
//
// Slide kinds introduced for Session 02 (Topic Selection & Literature
// Review). They join the shared FcSlide union in ../types.ts so the
// same deck, print view and renderer handle every class.

import type { FcIconName, FcSource, LiveLink } from '../types';

interface Base {
  id: string;
  label: string;
  notes?: string;
}

/** 13 module topics grouped into the four parts of the session */
export interface C2OutcomesSlide extends Base {
  kind: 'c2-outcomes';
  eyebrow: string;
  title: string;
  intro: string;
  parts: { part: string; title: string; icon: FcIconName; topics: string[] }[];
  footer: string;
}

export interface C2IcebreakerSlide extends Base {
  kind: 'c2-icebreaker';
  slug: string;
  joinPath: string;
  banner: { title: string; subtitle: string; line: string };
  steps: { title: string; detail: string }[];
  field: { questionId: string; title: string; options: { id: string; label: string }[] };
  problem: { questionId: string; title: string; sentence: string };
  papers: { questionId: string; title: string; options: { id: string; label: string }[] };
  challenge: { questionId: string; title: string; options: { id: string; label: string }[] };
  keyMessage: string;
}

export interface C2JourneySlide extends Base {
  kind: 'c2-journey';
  eyebrow: string;
  title: string;
  intro: string;
  topicSelection: string[];
  literatureReview: string[];
  chain: { label: string; hint: string }[];
}

export interface C2AreasSlide extends Base {
  kind: 'c2-areas';
  eyebrow: string;
  title: string;
  definition: string;
  areas: { field: string; icon: FcIconName; examples: string[] }[];
  steps: string[];
  remember: string;
}

export interface C2FunnelSlide extends Base {
  kind: 'c2-funnel';
  eyebrow: string;
  title: string;
  definition: string;
  examples: { tab: string; levels: { label: string; text: string }[] }[];
  criteria: string[];
  important: string;
}

/** Live multiple-choice quiz (any number of options). */
export interface C2LiveQuizSlide extends Base {
  kind: 'c2-live-quiz';
  live?: LiveLink;
  activity: number;
  total: number;
  title: string;
  instruction: string;
  minutes: number;
  options: { id: string; label: string; hint: string }[];
  items: { text: string; answer: string; why: string }[];
  /** small print under the cards, e.g. "illustrative scenarios" */
  footnote?: string;
}

export interface C2TopicCheckSlide extends Base {
  kind: 'c2-topic-check';
  eyebrow: string;
  title: string;
  intro: string;
  factors: { name: string; question: string; icon: FcIconName }[];
  finer: { letter: string; word: string; asks: string }[];
  takeaway: string;
  source: FcSource;
}

export interface C2GapsSlide extends Base {
  kind: 'c2-gaps';
  eyebrow: string;
  title: string;
  novelty: string;
  gap: string;
  types: { name: string; detail: string; example: string; icon: FcIconName }[];
  note: string;
  sources: FcSource[];
}

export interface C2GapFlowSlide extends Base {
  kind: 'c2-gap-flow';
  eyebrow: string;
  title: string;
  steps: { title: string; detail: string; icon: FcIconName }[];
  decision: { question: string; yes: string; no: string };
  warning: string;
  tip: string;
}

export interface C2ResearchQuestionsSlide extends Base {
  kind: 'c2-rq';
  eyebrow: string;
  title: string;
  definitions: { term: string; text: string; icon: FcIconName }[];
  topic: string;
  question: string;
  objectives: string[];
  hypotheses: { id: string; text: string }[];
  model: { pu: string; peou: string; intention: string };
  remember: string[];
  note: string;
  sources: FcSource[];
}

export interface C2DatabasesSlide extends Base {
  kind: 'c2-databases';
  eyebrow: string;
  title: string;
  intro: string;
  platforms: {
    name: string;
    what: string;
    bestFor: string;
    access: string;
    fact?: string;
    url: string;
  }[];
  extras: { name: string; note: string }[];
  sources: FcSource[];
}

export interface C2BooleanSlide extends Base {
  kind: 'c2-boolean';
  eyebrow: string;
  title: string;
  steps: string[];
  operators: { op: 'AND' | 'OR' | 'NOT'; effect: string; example: string }[];
  searchString: string;
  tip: string;
}

/** Instructor's live search demo: build a string, open it in real databases */
export interface C2SearchDemoSlide extends Base {
  kind: 'c2-search-demo';
  eyebrow: string;
  title: string;
  concepts: { name: string; terms: string[] }[];
  features: { name: string; what: string }[];
  researchGate: string;
  sources: FcSource[];
}

export interface C2EvaluateSlide extends Base {
  kind: 'c2-evaluate';
  eyebrow: string;
  title: string;
  questions: { q: string; look: string; icon: FcIconName }[];
  redFlags: string[];
  tools: { name: string; use: string; url: string }[];
  sources: FcSource[];
}

export interface C2MatrixSlide extends Base {
  kind: 'c2-matrix';
  eyebrow: string;
  title: string;
  intro: string;
  columns: string[];
  rows: string[][];
  note: string;
  sources: FcSource[];
}

export interface C2SynthesisSlide extends Base {
  kind: 'c2-synthesis';
  eyebrow: string;
  title: string;
  summary: string;
  synthesis: string;
  packExample: string;
  checklist: string[];
  keyMessage: string;
  sources: FcSource[];
}

export interface C2Paper {
  id: string;
  short: string;
  title: string;
  venue: string;
  url: string;
  objective: string;
  method: string;
  data: string;
  findings: string;
  limitations: string[];
  /** open-access copy on our site: <base>.pdf and <base>/<n>.webp per page */
  pdf?: { base: string; fileName: string; pages: number; width: number; height: number; licence: string };
  /** free full text on another site (used when we may not host a copy) */
  freeCopy?: { site: string; read: string; pdf: string };
}

export interface C2PaperPackSlide extends Base {
  kind: 'c2-paper-pack';
  eyebrow: string;
  title: string;
  intro: string;
  area: string;
  papers: C2Paper[];
  note: string;
}

export interface C2DetectiveSlide extends Base {
  kind: 'c2-detective';
  live?: LiveLink;
  activity: number;
  total: number;
  title: string;
  instruction: string;
  minutes: number;
  steps: { label: string; minutes: string }[];
  rule: string;
  present: string[];
  instructorRole: string;
  papers: { id: string; short: string }[];
  /** shown on the slide only when the presenter clicks "Answer key" */
  modelAnswer: { gap: string; type: string; evidence: string }[];
}

export interface C2WrapUpSlide extends Base {
  kind: 'c2-wrapup';
  eyebrow: string;
  title: string;
  outcomes: string[];
  challenge: string[];
  finalThought: string;
}

export type Class02Slide =
  | C2OutcomesSlide
  | C2IcebreakerSlide
  | C2JourneySlide
  | C2AreasSlide
  | C2FunnelSlide
  | C2LiveQuizSlide
  | C2TopicCheckSlide
  | C2GapsSlide
  | C2GapFlowSlide
  | C2ResearchQuestionsSlide
  | C2DatabasesSlide
  | C2BooleanSlide
  | C2SearchDemoSlide
  | C2EvaluateSlide
  | C2MatrixSlide
  | C2SynthesisSlide
  | C2PaperPackSlide
  | C2DetectiveSlide
  | C2WrapUpSlide;
