// src/data/fc-batch01/types.ts
//
// Types for the Research Foundation Course — Batch 01.
// Kept separate from src/types/slide.ts so the older workshop decks
// are never affected by changes made here.

import type { Class02Slide } from './class-02/slide-types';
import type { Class03Slide } from './class-03/slide-types';
import type { Class04Slide } from './class-04/slide-types';
import type { Class05Slide } from './class-05/slide-types';
import type { UsaSlide } from '@/data/usa-undergrad/slides';

/** Icon keys understood by components/fc-batch01/slides/primitives/Icon */
export type FcIconName =
  | 'spark'
  | 'target'
  | 'search'
  | 'chart'
  | 'bulb'
  | 'book'
  | 'briefcase'
  | 'globe'
  | 'heart'
  | 'users'
  | 'layers'
  | 'shield'
  | 'check'
  | 'repeat'
  | 'compass'
  | 'edit'
  | 'send'
  | 'database'
  | 'flask'
  | 'award'
  | 'clock'
  | 'alert'
  | 'cpu'
  | 'flag'
  | 'map'
  | 'lock'
  | 'link'
  | 'eye'
  | 'trending'
  | 'star';

export interface FcSource {
  label: string;
  url?: string;
}

export interface FcSpeaker {
  name: string;
  role: 'Keynote Speaker' | 'Guest Speaker';
  designations: string[];
  /** Optional photo under /public. A monogram is shown when missing. */
  image?: string;
  highlights: { label: string; value: string; detail?: string }[];
  focus?: string[];
}

/* ------------------------------------------------------------------ */
/* Course & class cards                                                */
/* ------------------------------------------------------------------ */

export interface FcClassCard {
  slug: string;
  number: number;
  shortTitle: string;
  title: string;
  date: string;
  topics: string[];
  keynote: string;
  guest: string;
  status: 'available' | 'coming-soon';
  href?: string;
}

/* ------------------------------------------------------------------ */
/* Slides                                                              */
/* ------------------------------------------------------------------ */

/** Ties an activity slide to its live backend session. */
export interface LiveLink {
  slug: string;
  /** student page reached from the QR code */
  joinPath: string;
}

interface Base {
  id: string;
  /** Short label used in the overview grid and the footer. */
  label: string;
  /** Presenter notes — shown with the N key, never on the slide. */
  notes?: string;
}

export interface CoverSlide extends Base {
  kind: 'cover';
  course: string;
  batch: string;
  session: string;
  title: string;
  subtitle: string;
  date: string;
  time: string;
  speakers: string[];
  background: string;
  /** 'shelf': text on the left, picture kept clear on the right */
  layout?: 'shelf';
  /** same order as `speakers`; shown by the 'shelf' layout */
  speakerRoles?: string[];
}

export interface SpeakersSlide extends Base {
  kind: 'speakers';
  eyebrow: string;
  title: string;
  speakers: FcSpeaker[];
}

export interface OutcomesSlide extends Base {
  kind: 'outcomes';
  eyebrow: string;
  title: string;
  intro: string;
  outcomes: { title: string; detail: string; icon: FcIconName }[];
  footer: string;
}

export interface IcebreakerSlide extends Base {
  kind: 'icebreaker';
  /** backend session slug */
  slug: string;
  /** student answer page, e.g. /fc-batch01/class-01/join */
  joinPath: string;
  banner: { title: string; subtitle: string; line: string };
  introduce: { title: string; points: string[]; note: string };
  experience: {
    questionId: string;
    title: string;
    prompt: string;
    options: { id: string; label: string }[];
  };
  interest: {
    questionId: string;
    title: string;
    options: { id: string; label: string }[];
  };
  dream: { questionId: string; title: string; prompt: string; closing: string };
}

export interface SectionSlide extends Base {
  kind: 'section';
  part: string;
  title: string;
  subtitle: string;
  topics: string[];
  illustration: 'curiosity' | 'compass' | 'shield' | 'path';
}

export interface DefinitionSlide extends Base {
  kind: 'definition';
  eyebrow: string;
  title: string;
  definition: string;
  officialDefinition: { text: string; source: FcSource };
  components: { title: string; detail: string; icon: FcIconName }[];
  criteria: string[];
}

export interface CompareSlide extends Base {
  kind: 'compare';
  eyebrow: string;
  title: string;
  left: { heading: string; text: string; example: string; icon: FcIconName };
  right: { heading: string; text: string; example: string; icon: FcIconName };
  takeaway: string;
}

export interface ActivitySortSlide extends Base {
  live?: LiveLink;
  kind: 'activity-sort';
  activity: number;
  title: string;
  instruction: string;
  minutes: number;
  items: { text: string; answer: 'search' | 'research'; why: string }[];
}

export interface PillarsSlide extends Base {
  kind: 'pillars';
  eyebrow: string;
  title: string;
  subtitle: string;
  pillars: { title: string; icon: FcIconName; points: string[] }[];
  keyMessage: string;
}

export interface CaseStudySlide extends Base {
  kind: 'case-study';
  eyebrow: string;
  title: string;
  subtitle: string;
  timeline: { year: string; text: string }[];
  stats: { value: string; label: string }[];
  quote: { text: string; source: string };
  lesson: string;
  sources: FcSource[];
}

export interface StatChartSlide extends Base {
  kind: 'stat-chart';
  eyebrow: string;
  title: string;
  subtitle: string;
  chart: {
    data: { name: string; value: number }[];
    unit: string;
    caption: string;
    highlightLast?: boolean;
  };
  highlights: { value: string; label: string }[];
  insight: string;
  sources: FcSource[];
}

export interface TaxonomySlide extends Base {
  kind: 'taxonomy';
  eyebrow: string;
  title: string;
  groups: {
    title: string;
    question: string;
    icon: FcIconName;
    items: { name: string; detail?: string }[];
  }[];
  note: string;
}

export interface QualitySlide extends Base {
  kind: 'quality';
  eyebrow: string;
  title: string;
  traits: { title: string; detail: string; icon: FcIconName }[];
  keyMessage: string;
}

export interface FinerSlide extends Base {
  kind: 'finer';
  eyebrow: string;
  title: string;
  subtitle: string;
  criteria: { letter: string; word: string; asks: string }[];
  source: FcSource;
}

export interface ActivityFinerSlide extends Base {
  live?: LiveLink;
  kind: 'activity-finer';
  activity: number;
  /** replaces the “Activity 02 of 03” badge (Batch-02 uses it as an ice-breaker) */
  badge?: string;
  title: string;
  instruction: string;
  minutes: number;
  candidates: {
    question: string;
    verdict: string;
    scores: Record<'F' | 'I' | 'N' | 'E' | 'R', boolean>;
  conditional?: ('F' | 'I' | 'N' | 'E' | 'R')[];
  }[];
}

export interface WorkflowSlide extends Base {
  kind: 'workflow';
  eyebrow: string;
  title: string;
  subtitle: string;
  steps: { title: string; detail: string; icon: FcIconName }[];
  note: string;
}

export interface VideoSlide extends Base {
  kind: 'video';
  eyebrow: string;
  title: string;
  subtitle: string;
  youtubeId: string;
  credit: string;
  discuss: string[];
}

export interface EthicsSlide extends Base {
  kind: 'ethics';
  eyebrow: string;
  title: string;
  misconduct: { title: string; detail: string }[];
  practices: { title: string; detail: string; icon: FcIconName }[];
  stats: { value: string; label: string }[];
  sources: FcSource[];
}

export interface AiUseSlide extends Base {
  kind: 'ai-use';
  eyebrow: string;
  title: string;
  dos: string[];
  donts: string[];
  study: {
    title: string;
    bars: { name: string; value: number }[];
    caption: string;
  };
  keyMessage: string;
  sources: FcSource[];
}

export interface ChallengesSlide extends Base {
  kind: 'challenges';
  eyebrow: string;
  title: string;
  items: { challenge: string; solution: string; icon: FcIconName }[];
}

export interface ThreePassSlide extends Base {
  kind: 'three-pass';
  eyebrow: string;
  title: string;
  subtitle: string;
  passes: { name: string; time: string; goal: string; steps: string[] }[];
  fiveCs: string[];
  source: FcSource;
}

export interface MistakesSlide extends Base {
  kind: 'mistakes';
  eyebrow: string;
  title: string;
  mistakes: { mistake: string; better: string }[];
  keyMessage: string;
}

export interface OpportunitiesSlide extends Base {
  kind: 'opportunities';
  eyebrow: string;
  title: string;
  columns: { heading: string; icon: FcIconName; points: string[] }[];
  opportunities: string[];
  note: string;
  image: string;
}

export interface RoadmapSlide extends Base {
  kind: 'roadmap';
  eyebrow: string;
  title: string;
  stages: { name: string; points: string[] }[];
  include: string[];
}

export interface ActivityGoalSlide extends Base {
  live?: LiveLink;
  kind: 'activity-goal';
  activity: number;
  title: string;
  instruction: string;
  minutes: number;
  fields: { key: string; question: string; placeholder: string }[];
  example: Record<string, string>;
  outcome: string;
}

export interface TakeawaysSlide extends Base {
  kind: 'takeaways';
  eyebrow: string;
  title: string;
  items: string[];
  closing: string;
}

export interface ClosingSlide extends Base {
  kind: 'closing';
  title: string;
  subtitle: string;
  discussion: string[];
  next: { label: string; title: string; date: string };
  website: string;
}

export interface ReferencesSlide extends Base {
  kind: 'references';
  eyebrow: string;
  title: string;
  references: { text: string; url?: string }[];
}

export type FcSlide =
  | CoverSlide
  | SpeakersSlide
  | OutcomesSlide
  | IcebreakerSlide
  | SectionSlide
  | DefinitionSlide
  | CompareSlide
  | ActivitySortSlide
  | PillarsSlide
  | CaseStudySlide
  | StatChartSlide
  | TaxonomySlide
  | QualitySlide
  | FinerSlide
  | ActivityFinerSlide
  | WorkflowSlide
  | VideoSlide
  | EthicsSlide
  | AiUseSlide
  | ChallengesSlide
  | ThreePassSlide
  | MistakesSlide
  | OpportunitiesSlide
  | RoadmapSlide
  | ActivityGoalSlide
  | TakeawaysSlide
  | ClosingSlide
  | ReferencesSlide
  | Class02Slide
  | Class03Slide
  | Class04Slide
  | Class05Slide
  | UsaSlide;

export interface FcDeckMeta {
  slug: string;
  course: string;
  batch: string;
  session: string;
  title: string;
  date: string;
  exitHref: string;
  printHref: string;
}
