// backend/src/class/classroom-live/activities/kinds/experiment-builder.kind.ts
//
// Group activity "From Dataset to Experimental Evaluation".
// Each group picks one real dataset and walks through eight steps on one
// phone: problem → structure → features & label → data-quality issues →
// preprocessing → split → metric → interpretation. When the presenter
// reveals the expert key ('_key'), every plan is auto-checked on the
// checkable steps and gets a score.

import { BadRequestException } from '@nestjs/common';
import type { KindAdminCard, KindDefinitionBase, KindHandler } from './kind-handler';
import { clean, requireChoice, requireMulti, requireText, splitMulti } from './kind-handler';

export const PLAN_ITEM = '_plan';
export const PLAN_KEY = '_key';

export interface Option {
  id: string;
  label: string;
}

export interface ExperimentDataset {
  id: string;
  label: string;
  title: string;
  task: string;
  source: string;
  facts: string[];
  columns: string[];
  sample: (string | number)[][];
  rowOptions: string[];
  rowsKey: string;
  labelOptions: Option[];
  labelKey: string;
  /** the raw column behind the label (must not be used as a feature) */
  labelColumn: string;
  /** features that would leak the answer for this task */
  leakFeatures: string[];
  issues: (Option & { real: boolean })[];
  prepKey: string[];
  metricBest: string[];
  keyNotes: string[];
}

export interface ExperimentBuilderDefinition extends KindDefinitionBase {
  kind: 'experiment-builder';
  datasets: ExperimentDataset[];
  prep: Option[];
  splits: (Option & { valid: boolean })[];
  metrics: Option[];
  risks: Option[];
  checks: Option[];
}

export interface PlanCard {
  id: string;
  name: string;
  dataset: string;
  values: Record<string, string>;
  createdAt: string;
  /** only after the key is revealed */
  checks?: Record<string, boolean>;
  score?: number;
}

export interface ExperimentBuilderData {
  datasets: (Omit<ExperimentDataset, 'rowsKey' | 'labelKey' | 'leakFeatures' | 'issues' | 'prepKey' | 'metricBest' | 'keyNotes'> & {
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
  })[];
  prep: Option[];
  splits: Option[];
  metrics: Option[];
  risks: Option[];
  checks: Option[];
  validSplits?: string[];
  plans: PlanCard[];
  keyRevealed: boolean;
}

/** Auto-check one plan against the expert key. */
export function checkPlan(def: ExperimentBuilderDefinition, ds: ExperimentDataset, v: Record<string, string>) {
  const features = splitMulti(v.features);
  const issues = splitMulti(v.issues);
  const prep = splitMulti(v.prep);
  const real = ds.issues.filter((i) => i.real).map((i) => i.id);
  const found = issues.filter((i) => real.includes(i)).length;
  const wrong = issues.filter((i) => !real.includes(i)).length;
  const checks: Record<string, boolean> = {
    rows: v.rows === ds.rowsKey,
    label: v.label === ds.labelKey,
    features: !features.includes(ds.labelColumn) && !features.some((f) => ds.leakFeatures.includes(f)),
    issues: found >= Math.ceil(real.length / 2) && wrong <= 1,
    prep: ds.prepKey.every((p) => prep.includes(p)),
    split: def.splits.some((s) => s.id === v.split && s.valid),
    metric: ds.metricBest.includes(v.metric),
  };
  const ids = def.checks.map((c) => c.id);
  const passed = ids.filter((id) => checks[id]).length;
  return { checks, score: Math.round((passed / ids.length) * 100) };
}

export const experimentBuilderKind: KindHandler<ExperimentBuilderDefinition> = {
  kind: 'experiment-builder',

  revealTargets: () => [{ id: PLAN_KEY, label: 'Expert key & scores' }],

  validate({ def, itemId, raw }) {
    if (itemId !== PLAN_ITEM) throw new BadRequestException('Unknown item');
    const out: Record<string, string> = {};
    out.name = requireText(raw, 'name', 'group name', 2, 40);
    out.dataset = requireChoice(raw, 'dataset', 'a dataset', def.datasets.map((d) => d.id));
    const ds = def.datasets.find((d) => d.id === out.dataset)!;
    out.problem = requireText(raw, 'problem', '1 · Research problem', 5, 160);
    out.rows = requireChoice(raw, 'rows', '2 · Number of rows', ds.rowOptions);
    out.label = requireChoice(raw, 'label', '3 · Label', ds.labelOptions.map((o) => o.id));
    out.features = requireMulti(raw, 'features', '3 · Features', ds.columns, 2);
    out.issues = requireMulti(raw, 'issues', '4 · Data-quality issues', ds.issues.map((i) => i.id), 1);
    out.prep = requireMulti(raw, 'prep', '5 · Preprocessing', def.prep.map((p) => p.id), 1);
    out.split = requireChoice(raw, 'split', '6 · Split', def.splits.map((s) => s.id));
    out.metric = requireChoice(raw, 'metric', '7 · Metric', def.metrics.map((m) => m.id));
    out.metricWhy = requireText(raw, 'metricWhy', '7 · Why this metric', 3, 140);
    out.risks = requireMulti(raw, 'risks', '8 · Risks', def.risks.map((r) => r.id), 1);
    out.interpret = clean(raw.interpret).slice(0, 160);
    return out;
  },

  view({ def, responses, revealed }) {
    const showKey = revealed.includes(PLAN_KEY);
    const all = responses.filter((r) => r.itemId === PLAN_ITEM);

    const plans: PlanCard[] = [];
    const cards: KindAdminCard[] = [];
    for (const r of all) {
      const { name = '', dataset = '', ...values } = r.payload;
      cards.push({ id: r.id, name, values: { dataset, ...values }, createdAt: r.createdAt, hidden: r.hidden });
      if (r.hidden) continue;
      const ds = def.datasets.find((d) => d.id === dataset);
      const card: PlanCard = { id: r.id, name, dataset, values, createdAt: r.createdAt };
      if (showKey && ds) Object.assign(card, checkPlan(def, ds, r.payload));
      plans.push(card);
    }

    const data: ExperimentBuilderData = {
      datasets: def.datasets.map((d) => ({
        id: d.id,
        label: d.label,
        title: d.title,
        task: d.task,
        source: d.source,
        facts: d.facts,
        columns: d.columns,
        sample: d.sample,
        rowOptions: d.rowOptions,
        labelOptions: d.labelOptions,
        labelColumn: d.labelColumn,
        issues: d.issues.map(({ id, label }) => ({ id, label })),
        ...(showKey
          ? {
              key: {
                rows: d.rowsKey,
                label: d.labelKey,
                leakFeatures: d.leakFeatures,
                realIssues: d.issues.filter((i) => i.real).map((i) => i.id),
                prep: d.prepKey,
                metricBest: d.metricBest,
                notes: d.keyNotes,
              },
            }
          : {}),
      })),
      prep: def.prep,
      splits: def.splits.map(({ id, label }) => ({ id, label })),
      metrics: def.metrics,
      risks: def.risks,
      checks: def.checks,
      ...(showKey ? { validSplits: def.splits.filter((s) => s.valid).map((s) => s.id) } : {}),
      plans,
      keyRevealed: showKey,
    };
    return { data, submitted: plans.length, cards };
  },
};
