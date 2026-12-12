// src/data/fc-batch01/class-05/slide-types.ts
//
// Slide kinds introduced for Session 05
// (AI-Powered Research Workflow — tools, prompt engineering, integrity).

import type { FcSource, FcSpeaker, LiveLink } from '../types';

/** Icons used by Class 05 layouts (mapped to react-icons in C5Icons). */
export type C5Icon =
  | 'bulb'
  | 'target'
  | 'search'
  | 'book'
  | 'list'
  | 'edit'
  | 'type'
  | 'folder'
  | 'shield'
  | 'tool'
  | 'user'
  | 'share'
  | 'check'
  | 'alert'
  | 'message'
  | 'layers'
  | 'globe'
  | 'file'
  | 'award'
  | 'link';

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

/** A tool as shown on tool cards. `url` is the official site. */
export interface C5Tool {
  name: string;
  url: string;
  /** short, factual description */
  what: string;
  /** brand-neutral monogram colour */
  tone?: 'primary' | 'secondary' | 'support' | 'soft';
}

export interface C5SpeakersSlide extends Base {
  kind: 'c5-speakers';
  eyebrow: string;
  title: string;
  speakers: FcSpeaker[];
}

export interface C5ObjectivesSlide extends Base {
  kind: 'c5-objectives';
  eyebrow: string;
  title: string;
  objectives: { text: string; icon: C5Icon }[];
  footer: string;
}

/** Ice-breaker (rank poll). Content comes live from the backend; this copy is the offline / print fallback. */
export interface C5IcebreakerSlide extends Base {
  kind: 'c5-icebreaker';
  live?: LiveLink;
  title: string;
  topic: string;
  struggles: string[];
  question: string;
  items: { id: string; label: string; note?: string }[];
  steps: string[];
  takeaway: string;
}

export interface C5LandscapeSlide extends Base {
  kind: 'c5-landscape';
  eyebrow: string;
  title: string;
  areas: { name: string; icon: C5Icon }[];
  traditional: string[];
  assisted: string[];
  note: string;
}

export interface C5ResponsibleSlide extends Base {
  kind: 'c5-responsible';
  eyebrow: string;
  title: string;
  can: string[];
  careful: string[];
  rules: string[];
  stat: { gpt35: number; gpt4: number; label: string; source: FcSource };
  policies: { who: string; rule: string; source: FcSource }[];
  remember: string;
}

export interface C5AssistantsSlide extends Base {
  kind: 'c5-assistants';
  eyebrow: string;
  title: string;
  tools: C5Tool[];
  uses: string[];
  criteria: { name: string; check: string }[];
  tip: string;
}

export interface C5PromptSlide extends Base {
  kind: 'c5-prompt';
  eyebrow: string;
  title: string;
  parts: { id: string; name: string; question: string }[];
  weak: string;
  /** the improved prompt, one segment per part id */
  improved: { part: string; text: string }[];
  loop: string[];
  note: string;
}

/** Activity 01 — Prompt Lab (prompt-builder kind). Offline fallback keeps the slots. */
export interface C5PromptLabSlide extends LiveActivity {
  kind: 'c5-prompt-lab';
  scenario: string;
  slots: { id: string; label: string; options: string[] }[];
}

/** One tool deep-dive (Perplexity, Elicit & Consensus). */
export interface C5ToolSlide extends Base {
  kind: 'c5-tool';
  eyebrow: string;
  title: string;
  tools: C5Tool[];
  how: { title: string; text: string }[];
  example: { label: string; text: string };
  checks: string[];
  caution: { title: string; text: string };
  sources: FcSource[];
}

export interface C5GraphSlide extends Base {
  kind: 'c5-graph';
  eyebrow: string;
  title: string;
  tools: C5Tool[];
  steps: string[];
  quote: string;
  sources: FcSource[];
}

export interface C5NotebookSlide extends Base {
  kind: 'c5-notebook';
  eyebrow: string;
  title: string;
  tool: C5Tool;
  rename: string;
  flow: string[];
  questions: { q: string; field: string }[];
  paper: { citation: string; url: string; summary: Record<string, string> };
  check: string;
  sources: FcSource[];
}

/** Activity 02 — Citation Detective (human-classifier kind). */
export interface C5CitationsSlide extends LiveActivity {
  kind: 'c5-citations';
  positive: string;
  negative: string;
  items: { text: string; truth: 'problem' | 'ok'; cue: string }[];
  checks: string[];
  footnote: string;
}

export interface C5WritingSlide extends Base {
  kind: 'c5-writing';
  eyebrow: string;
  title: string;
  tools: C5Tool[];
  dos: string[];
  donts: string[];
  detector: { value: string; label: string; source: FcSource };
  quote: string;
  sources: FcSource[];
}

export interface C5ToolboxSlide extends Base {
  kind: 'c5-toolbox';
  eyebrow: string;
  title: string;
  stages: { name: string; icon: C5Icon; tools: string[] }[];
  note: string;
}

export interface C5ProfilesSlide extends Base {
  kind: 'c5-profiles';
  eyebrow: string;
  title: string;
  tools: (C5Tool & { why: string })[];
  checklist: string[];
  warning: string;
}

export interface C5DemoStep {
  tool: string;
  url: string;
  goal: string;
  /** what to type — copyable */
  prompt: string;
  show: string[];
  verify: string;
}

export interface C5DemoSlide extends Base {
  kind: 'c5-demo';
  eyebrow: string;
  title: string;
  topic: string;
  steps: C5DemoStep[];
  matrix: {
    columns: string[];
    rows: { cite: string; url: string; cells: string[] }[];
    note: string;
  };
}

/** Activity 03 — groups build and present a workflow (group-form kind). */
export interface C5WorkflowSlide extends LiveActivity {
  kind: 'c5-workflow';
  topic: string;
  tasks: string[];
  discussion: string[];
  phases: { name: string; minutes: string }[];
}

export type Class05Slide =
  | C5SpeakersSlide
  | C5ObjectivesSlide
  | C5IcebreakerSlide
  | C5LandscapeSlide
  | C5ResponsibleSlide
  | C5AssistantsSlide
  | C5PromptSlide
  | C5PromptLabSlide
  | C5ToolSlide
  | C5GraphSlide
  | C5NotebookSlide
  | C5CitationsSlide
  | C5WritingSlide
  | C5ToolboxSlide
  | C5ProfilesSlide
  | C5DemoSlide
  | C5WorkflowSlide;
