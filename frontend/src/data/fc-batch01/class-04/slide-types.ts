// src/data/fc-batch01/class-04/slide-types.ts
//
// Slide kinds introduced for Session 04
// (AI, ML & Experimental Research — Python data-analysis workflow).

import type { FcSource, FcSpeaker, LiveLink } from '../types';

/** Icons used by Class 04 layouts (mapped to react-icons in the renderer). */
export type C4Icon =
  | 'image'
  | 'mail'
  | 'shield'
  | 'heart'
  | 'cpu'
  | 'eye'
  | 'mic'
  | 'message'
  | 'map'
  | 'thumbs'
  | 'truck'
  | 'activity'
  | 'lock'
  | 'database'
  | 'chart'
  | 'layers'
  | 'code'
  | 'search'
  | 'globe';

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

export interface C4SpeakersSlide extends Base {
  kind: 'c4-speakers';
  eyebrow: string;
  title: string;
  speakers: FcSpeaker[];
}

export interface C4ObjectivesSlide extends Base {
  kind: 'c4-objectives';
  eyebrow: string;
  title: string;
  objectives: { text: string; icon: C4Icon }[];
  footer: string;
}

/** Ice-breaker “mind meter”. Content is served live by the backend; this copy is the offline / print fallback. */
export interface C4IcebreakerSlide extends Base {
  kind: 'c4-icebreaker';
  live?: LiveLink;
  title: string;
  intro: string;
  systems: { id: string; label: string; icon: C4Icon }[];
  questions: string[];
  steps: string[];
  /** offline copy of the answer options; dataOptions[i] is the key for systems[i] */
  learnOptions: string[];
  learnBest: number;
  dataOptions: string[];
  understandEnds: [string, string];
}

export interface C4AiSlide extends Base {
  kind: 'c4-ai';
  eyebrow: string;
  title: string;
  definition: string;
  applications: { name: string; example: string; icon: C4Icon }[];
  everyday: string[];
  keyIdea: string;
  sources: FcSource[];
}

export interface C4NestedSlide extends Base {
  kind: 'c4-nested';
  eyebrow: string;
  title: string;
  layers: { name: string; short: string; definition: string; example: string }[];
  programming: { traditional: [string, string, string]; ml: [string, string, string] };
  remember: string;
  sources: FcSource[];
}

export interface C4OpportunitiesSlide extends Base {
  kind: 'c4-opportunities';
  eyebrow: string;
  title: string;
  areas: { name: string; icon: C4Icon; topics: string[] }[];
  question: string;
  stat: { value: string; label: string; source: FcSource };
  sources: FcSource[];
}

export interface C4PythonSlide extends Base {
  kind: 'c4-python';
  eyebrow: string;
  title: string;
  dataScience: string;
  dataAnalytics: string;
  why: string;
  libraries: { name: string; role: string; code: string }[];
  workflow: string[];
  stat: { value: string; label: string; source: FcSource };
  sources: FcSource[];
}

export interface C4DatasetSlide extends Base {
  kind: 'c4-dataset';
  eyebrow: string;
  title: string;
  definition: string;
  terms: { id: 'observation' | 'feature' | 'label' | 'dataset'; name: string; text: string }[];
  table: { columns: string[]; rows: (string | number)[][]; label: string };
  footnote: string;
}

export interface C4PreprocessSlide extends Base {
  kind: 'c4-preprocess';
  eyebrow: string;
  title: string;
  steps: { id: string; name: string; what: string; before: string; after: string }[];
  keyIdea: string;
  realExample: { text: string; source: FcSource };
}

export interface C4ExperimentSlide extends Base {
  kind: 'c4-experiment';
  eyebrow: string;
  title: string;
  definition: string;
  components: string[];
  example: { problem: string; question: string; plan: string[] };
  important: string;
}

export interface C4SplitSlide extends Base {
  kind: 'c4-split';
  eyebrow: string;
  title: string;
  features: string;
  labels: string;
  parts: { name: string; share: number; use: string }[];
  total: number;
  workflow: string[];
  fit: { name: string; text: string }[];
  leakage: { value: string; label: string; source: FcSource };
  note: string;
}

/** Activity 01 — the class classifies URLs; offline fallback keeps truth & cues. */
export interface C4ClassifierSlide extends LiveActivity {
  kind: 'c4-classifier';
  positive: string;
  negative: string;
  items: { text: string; truth: 'phish' | 'legit'; cue: string }[];
  footnote: string;
}

export interface C4MetricsSlide extends Base {
  kind: 'c4-metrics';
  eyebrow: string;
  title: string;
  intro: string;
  metrics: { name: string; formula: string; question: string }[];
  presets: { name: string; tp: number; fp: number; fn: number; tn: number; note: string }[];
  important: string;
  sources: FcSource[];
}

export type C4DemoOutput =
  | { type: 'table'; columns: string[]; rows: (string | number)[][]; caption?: string }
  | { type: 'text'; text: string }
  | { type: 'bars'; title: string; bars: { label: string; value: number; tone: 'a' | 'b' }[] }
  | { type: 'hist'; title: string; bins: number[]; series: { name: string; tone: 'a' | 'b'; counts: number[] }[] }
  | { type: 'metrics'; rows: { name: string; baseline: number; model: number }[]; matrix: { tn: number; fp: number; fn: number; tp: number } };

export interface C4DemoSlide extends Base {
  kind: 'c4-demo';
  eyebrow: string;
  title: string;
  colabUrl: string;
  notebookUrl: string;
  csvUrl: string;
  dataset: { name: string; facts: string[]; source: FcSource };
  cells: { title: string; code: string; output: C4DemoOutput; say: string }[];
}

export interface C4CasesSlide extends Base {
  kind: 'c4-cases';
  eyebrow: string;
  title: string;
  cases: {
    title: string;
    objective: string;
    icon: C4Icon;
    pipeline: { step: string; value: string }[];
    dataset: { name: string; detail: string; source: FcSource };
  }[];
  discussion: string;
}

export interface C4BuilderSlide extends LiveActivity {
  kind: 'c4-builder';
  tasks: string[];
  datasets: { id: string; label: string; title: string }[];
  discussion: string[];
  phases: { name: string; minutes: string }[];
}

export type Class04Slide =
  | C4SpeakersSlide
  | C4ObjectivesSlide
  | C4IcebreakerSlide
  | C4AiSlide
  | C4NestedSlide
  | C4OpportunitiesSlide
  | C4PythonSlide
  | C4DatasetSlide
  | C4PreprocessSlide
  | C4ExperimentSlide
  | C4SplitSlide
  | C4ClassifierSlide
  | C4MetricsSlide
  | C4DemoSlide
  | C4CasesSlide
  | C4BuilderSlide;
