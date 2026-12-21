// backend/src/class/classroom-live/activities/kinds/human-classifier.kind.ts
//
// "You are the model": every phone labels the same items as positive /
// negative (e.g. Phishing / Legitimate). When the presenter reveals the
// truth for an item, it joins the class-wide confusion matrix, and the
// slide computes accuracy, precision, recall and F1 from the class's own
// predictions. Phones compute their personal matrix from their answers.

import { BadRequestException } from '@nestjs/common';
import type { KindDefinitionBase, KindHandler } from './kind-handler';
import { metrics, pct, requireChoice } from './kind-handler';

export const CLASSIFY_ITEM = '_classify';

export interface HumanClassifierDefinition extends KindDefinitionBase {
  kind: 'human-classifier';
  positive: { id: string; label: string };
  negative: { id: string; label: string };
  items: { id: string; text: string; truth: string; cue: string }[];
}

export interface HumanClassifierData {
  positive: { id: string; label: string };
  negative: { id: string; label: string };
  items: { id: string; text: string; positivePct: number; truth?: string; cue?: string }[];
  /** over revealed items only; positive class first */
  matrix: { tp: number; fp: number; fn: number; tn: number };
  metrics: { accuracy: number; precision: number; recall: number; f1: number };
  revealedCount: number;
  /** distribution of each student's correct answers over revealed items */
  scoreSpread: number[];
  submissions: number;
}

export const humanClassifierKind: KindHandler<HumanClassifierDefinition> = {
  kind: 'human-classifier',

  revealTargets: (def) => def.items.map((it, i) => ({ id: it.id, label: `Item ${i + 1}` })),

  validate({ def, itemId, raw }) {
    if (itemId !== CLASSIFY_ITEM) throw new BadRequestException('Unknown item');
    const allowed = [def.positive.id, def.negative.id];
    const out: Record<string, string> = {};
    def.items.forEach((it, i) => (out[it.id] = requireChoice(raw, it.id, `item ${i + 1}`, allowed)));
    return out;
  },

  view({ def, responses, revealed }) {
    const all = responses.filter((r) => r.itemId === CLASSIFY_ITEM && !r.hidden);
    const shown = def.items.filter((it) => revealed.includes(it.id));
    const m = { tp: 0, fp: 0, fn: 0, tn: 0 };
    const spread = Array.from({ length: shown.length + 1 }, () => 0);
    for (const r of all) {
      let correct = 0;
      for (const it of shown) {
        const said = r.payload[it.id] === def.positive.id;
        const is = it.truth === def.positive.id;
        if (said && is) m.tp += 1;
        else if (said && !is) m.fp += 1;
        else if (!said && is) m.fn += 1;
        else m.tn += 1;
        if (said === is) correct += 1;
      }
      if (shown.length) spread[correct] += 1;
    }
    const data: HumanClassifierData = {
      positive: def.positive,
      negative: def.negative,
      items: def.items.map((it) => ({
        id: it.id,
        text: it.text,
        positivePct: pct(all.filter((r) => r.payload[it.id] === def.positive.id).length, all.length),
        ...(revealed.includes(it.id) ? { truth: it.truth, cue: it.cue } : {}),
      })),
      matrix: m,
      metrics: metrics(m),
      revealedCount: shown.length,
      scoreSpread: shown.length ? spread : [],
      submissions: all.length,
    };
    return { data, submitted: all.length };
  },
};
