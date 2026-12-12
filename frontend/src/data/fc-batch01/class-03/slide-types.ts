// src/data/fc-batch01/class-03/slide-types.ts
//
// Slide kinds introduced for Session 03 (Research Methodology & Study Design).

import type { FcIconName, FcSource, LiveLink } from '../types';

interface Base {
  id: string;
  label: string;
  notes?: string;
}

interface LiveActivity extends Base {
  live?: LiveLink;
  activity: number;
  title: string;
  instruction: string;
  minutes: number;
}

/** Ice-breaker: every phone builds a path, the slide draws a live flow */
export interface C3IcebreakerSlide extends Base {
  kind: 'c3-icebreaker';
  live?: LiveLink;
  title: string;
  question: string;
  steps: { title: string; detail: string }[];
  path: { id: string; label: string; options: { id: string; label: string }[] }[];
  keyMessage: string;
}

export interface C3MethodologySlide extends Base {
  kind: 'c3-methodology';
  eyebrow: string;
  title: string;
  definition: string;
  answers: { q: string; icon: FcIconName }[];
  methods: { text: string; examples: string[] };
  methodology: string;
  remember: string;
}

export interface C3ApproachesSlide extends Base {
  kind: 'c3-approaches';
  eyebrow: string;
  title: string;
  approaches: { name: string; focus: string; data: string; methods: string; examples: string[]; icon: FcIconName }[];
  keyMessage: string;
  sources: FcSource[];
}

export interface C3DesignsSlide extends Base {
  kind: 'c3-designs';
  eyebrow: string;
  title: string;
  designs: { name: string; aim: string; example: string; methods: string; icon: FcIconName }[];
  observational: string;
  important: string;
  sources: FcSource[];
}

export interface C3FinderNode {
  id: string;
  question?: string;
  yes?: string;
  no?: string;
  result?: { design: string; detail: string; example: string };
}

export interface C3DesignFinderSlide extends Base {
  kind: 'c3-design-finder';
  eyebrow: string;
  title: string;
  intro: string;
  nodes: C3FinderNode[];
  tryThese: string[];
}

export interface C3SpeedSlide extends LiveActivity {
  kind: 'c3-speed';
  items: { text: string; options: string[]; answer: number; why: string }[];
  footnote: string;
}

export interface C3SamplingSlide extends Base {
  kind: 'c3-sampling';
  eyebrow: string;
  title: string;
  population: string;
  sample: string;
  example: { label: string; value: string }[];
  techniques: { id: string; name: string; group: 'Probability' | 'Non-probability'; how: string }[];
  considerations: string[];
  keyMessage: string;
}

export interface C3CollectionSlide extends Base {
  kind: 'c3-collection';
  eyebrow: string;
  title: string;
  definition: string;
  primary: { text: string; examples: string[] };
  secondary: { text: string; examples: string[] };
  csSources: { name: string; url?: string }[];
  before: string[];
  sources: FcSource[];
}

export interface C3VariablesSlide extends Base {
  kind: 'c3-variables';
  eyebrow: string;
  title: string;
  instrument: string;
  instruments: string[];
  example: { topic: string; iv: string; dv: string; controls: string[] };
  definitions: { name: string; text: string }[];
  tips: string[];
}

export interface C3FlawSlide extends LiveActivity {
  kind: 'c3-flaw';
  lines: { text: string; flaw: string | null; why: string }[];
  flawTypes: { name: string; hint: string }[];
  footnote: string;
}

export interface C3AnalysisSlide extends Base {
  kind: 'c3-analysis';
  eyebrow: string;
  title: string;
  dataTypes: { id: string; label: string }[];
  goals: { id: string; label: string }[];
  rules: { data: string; goal: string; method: string; why: string }[];
  descriptive: string[];
  qualitative: string[];
  ml: string[];
  metrics: string[];
  tools: string[];
  remember: string;
  sources: FcSource[];
}

export interface C3QualitySlide extends Base {
  kind: 'c3-quality';
  eyebrow: string;
  title: string;
  ethics: string[];
  biases: { name: string; detail: string }[];
  reduce: string[];
  important: string;
  sources: FcSource[];
}

export interface C3ReproSlide extends Base {
  kind: 'c3-repro';
  eyebrow: string;
  title: string;
  stat: { value: string; label: string; source: FcSource };
  vague: string;
  clear: string;
  marks: { text: string; tag: string }[];
  checklist: string[];
  footnote: string;
}

export interface C3BlueprintSlide extends Base {
  kind: 'c3-blueprint';
  eyebrow: string;
  title: string;
  steps: { name: string; points: string[]; icon: FcIconName }[];
  flow: string[];
  principle: string;
}

export interface C3DesignerSlide extends LiveActivity {
  kind: 'c3-designer';
  scenarios: { id: string; label: string; title: string; icon: FcIconName }[];
  phases: { name: string; detail: string; minutes: string }[];
  challenges: string[];
}

export interface C3HypothesisSlide extends Base {
  kind: 'c3-hypothesis';
  eyebrow: string;
  title: string;
  question: string;
  h0: string;
  h1: string;
  steps: string[];
  errors: { name: string; detail: string }[];
  note: string;
  sources: FcSource[];
}

export interface C3ProposalSlide extends Base {
  kind: 'c3-proposal';
  eyebrow: string;
  title: string;
  sections: { name: string; purpose: string }[];
  note: string;
}

export interface C3ProblemSlide extends Base {
  kind: 'c3-problem';
  eyebrow: string;
  title: string;
  steps: { name: string; starter: string; example: string }[];
  tip: string;
}

export interface C3ObjectivesSlide extends Base {
  kind: 'c3-objectives';
  eyebrow: string;
  title: string;
  general: string;
  specific: string[];
  smart: { letter: string; word: string }[];
  use: string[];
  avoid: string[];
}

export interface C3TimelineSlide extends Base {
  kind: 'c3-timeline';
  eyebrow: string;
  title: string;
  months: string[];
  tasks: { name: string; start: number; end: number; milestone?: boolean }[];
  tips: string[];
  footnote: string;
}

export type Class03Slide =
  | C3IcebreakerSlide
  | C3MethodologySlide
  | C3ApproachesSlide
  | C3DesignsSlide
  | C3DesignFinderSlide
  | C3SpeedSlide
  | C3SamplingSlide
  | C3CollectionSlide
  | C3VariablesSlide
  | C3FlawSlide
  | C3AnalysisSlide
  | C3QualitySlide
  | C3ReproSlide
  | C3BlueprintSlide
  | C3DesignerSlide
  | C3HypothesisSlide
  | C3ProposalSlide
  | C3ProblemSlide
  | C3ObjectivesSlide
  | C3TimelineSlide;
