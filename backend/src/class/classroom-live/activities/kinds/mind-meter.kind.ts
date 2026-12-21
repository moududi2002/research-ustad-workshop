// backend/src/class/classroom-live/activities/kinds/mind-meter.kind.ts
//
// Ice-breaker "mind meter": one submission per phone with three parts —
//   learn      · one choice (how does a computer learn?)
//   understand · a 0–10 slider (does it understand like a human?)
//   data       · match each system to the data it needs
// The presenter can reveal the answer key ('_key') for parts 1 and 3.

import type { KindDefinitionBase, KindHandler } from './kind-handler';
import { clean, pct, requireChoice } from './kind-handler';
import { BadRequestException } from '@nestjs/common';

export const MIND_ITEM = '_mind';
export const MIND_KEY = '_key';

export interface MindMeterDefinition extends KindDefinitionBase {
  kind: 'mind-meter';
  systems: { id: string; label: string; icon: string }[];
  learn: { question: string; options: { id: string; label: string }[]; best: string; why: string };
  understand: { question: string; left: string; right: string };
  data: { question: string; options: { id: string; label: string }[]; key: Record<string, string> };
}

export interface MindMeterData {
  systems: MindMeterDefinition['systems'];
  learn: { question: string; options: { id: string; label: string }[]; percents: Record<string, number>; best?: string; why?: string };
  understand: { question: string; left: string; right: string; counts: number[]; mean: number | null };
  data: {
    question: string;
    options: { id: string; label: string }[];
    /** systemId → optionId → % of the class */
    matrix: Record<string, Record<string, number>>;
    key?: Record<string, string>;
  };
  submissions: number;
}

export const mindMeterKind: KindHandler<MindMeterDefinition> = {
  kind: 'mind-meter',

  revealTargets: () => [{ id: MIND_KEY, label: 'Answer key (learning & data)' }],

  validate({ def, itemId, raw }) {
    if (itemId !== MIND_ITEM) throw new BadRequestException('Unknown item');
    const out: Record<string, string> = {};
    out.learn = requireChoice(raw, 'learn', def.learn.question, def.learn.options.map((o) => o.id));
    const u = Number(clean(raw.understand));
    if (!Number.isInteger(u) || u < 0 || u > 10) throw new BadRequestException('Please move the slider (0–10)');
    out.understand = String(u);
    const ids = def.data.options.map((o) => o.id);
    for (const s of def.systems) out[`d_${s.id}`] = requireChoice(raw, `d_${s.id}`, `data for “${s.label}”`, ids);
    return out;
  },

  view({ def, responses, revealed }) {
    const all = responses.filter((r) => r.itemId === MIND_ITEM && !r.hidden);
    const n = all.length;
    const showKey = revealed.includes(MIND_KEY);

    const learnCounts: Record<string, number> = {};
    def.learn.options.forEach((o) => (learnCounts[o.id] = 0));
    const counts = Array.from({ length: 11 }, () => 0);
    let sum = 0;
    const matrix: Record<string, Record<string, number>> = {};
    const raw: Record<string, Record<string, number>> = {};
    for (const s of def.systems) {
      raw[s.id] = Object.fromEntries(def.data.options.map((o) => [o.id, 0]));
    }
    for (const r of all) {
      if (r.payload.learn in learnCounts) learnCounts[r.payload.learn] += 1;
      const u = Number(r.payload.understand);
      if (Number.isInteger(u) && u >= 0 && u <= 10) {
        counts[u] += 1;
        sum += u;
      }
      for (const s of def.systems) {
        const v = r.payload[`d_${s.id}`];
        if (v in raw[s.id]) raw[s.id][v] += 1;
      }
    }
    for (const s of def.systems) {
      matrix[s.id] = Object.fromEntries(def.data.options.map((o) => [o.id, pct(raw[s.id][o.id], n)]));
    }

    const data: MindMeterData = {
      systems: def.systems,
      learn: {
        question: def.learn.question,
        options: def.learn.options,
        percents: Object.fromEntries(def.learn.options.map((o) => [o.id, pct(learnCounts[o.id], n)])),
        ...(showKey ? { best: def.learn.best, why: def.learn.why } : {}),
      },
      understand: { ...def.understand, counts, mean: n ? Math.round((sum / n) * 10) / 10 : null },
      data: {
        question: def.data.question,
        options: def.data.options,
        matrix,
        ...(showKey ? { key: def.data.key } : {}),
      },
      submissions: n,
    };
    return { data, submitted: n };
  },
};
