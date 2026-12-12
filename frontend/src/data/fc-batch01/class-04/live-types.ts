// src/data/fc-batch01/class-04/live-types.ts
//
// Typed views of `view.data` for the Class 04 plug-in activity kinds.
// Mirrors backend/src/fc-batch01/activities/kinds/*.kind.ts.

import type { ActivityPublicView } from '../live/activity-types';

export interface Option {
  id: string;
  label: string;
}

/* ---------------- mind-meter (ice-breaker) */
export interface MindMeterData {
  systems: { id: string; label: string; icon: string }[];
  learn: { question: string; options: Option[]; percents: Record<string, number>; best?: string; why?: string };
  understand: { question: string; left: string; right: string; counts: number[]; mean: number | null };
  data: { question: string; options: Option[]; matrix: Record<string, Record<string, number>>; key?: Record<string, string> };
  submissions: number;
}

/* ---------------- human-classifier (Activity 01) */
export interface Matrix {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
}
export interface Metrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
}
export interface HumanClassifierData {
  positive: Option;
  negative: Option;
  items: { id: string; text: string; positivePct: number; truth?: string; cue?: string }[];
  matrix: Matrix;
  metrics: Metrics;
  revealedCount: number;
  scoreSpread: number[];
  submissions: number;
}

/* ---------------- experiment-builder (Activity 02) */
export interface ExperimentDatasetView {
  id: string;
  label: string;
  title: string;
  task: string;
  source: string;
  facts: string[];
  columns: string[];
  sample: (string | number)[][];
  rowOptions: string[];
  labelOptions: Option[];
  labelColumn: string;
  issues: Option[];
  key?: {
    rows: string;
    label: string;
    leakFeatures: string[];
    realIssues: string[];
    prep: string[];
    metricBest: string[];
    notes: string[];
  };
}
export interface PlanCard {
  id: string;
  name: string;
  dataset: string;
  values: Record<string, string>;
  createdAt: string;
  checks?: Record<string, boolean>;
  score?: number;
}
export interface ExperimentBuilderData {
  datasets: ExperimentDatasetView[];
  prep: Option[];
  splits: Option[];
  metrics: Option[];
  risks: Option[];
  checks: Option[];
  validSplits?: string[];
  plans: PlanCard[];
  keyRevealed: boolean;
}

/* ---------------- typed accessors */
export const mindData = (v: ActivityPublicView | null | undefined) =>
  v?.kind === 'mind-meter' ? (v.data as MindMeterData) : undefined;
export const classifierData = (v: ActivityPublicView | null | undefined) =>
  v?.kind === 'human-classifier' ? (v.data as HumanClassifierData) : undefined;
export const builderData = (v: ActivityPublicView | null | undefined) =>
  v?.kind === 'experiment-builder' ? (v.data as ExperimentBuilderData) : undefined;

/** Same maths as the backend (positive class first). */
export function metricsOf(m: Matrix): Metrics {
  const total = m.tp + m.fp + m.fn + m.tn;
  const precision = m.tp + m.fp ? m.tp / (m.tp + m.fp) : 0;
  const recall = m.tp + m.fn ? m.tp / (m.tp + m.fn) : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  const r = (x: number) => Math.round(x * 1000) / 1000;
  return { accuracy: r(total ? (m.tp + m.tn) / total : 0), precision: r(precision), recall: r(recall), f1: r(f1) };
}

export const splitMulti = (v: string | undefined) => (v ? v.split('|').filter(Boolean) : []);
