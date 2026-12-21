// backend/src/class/classroom-live/activities/kinds/rank-poll.kind.ts
//
// Rank poll: every phone picks its top N items in order (1st, 2nd, 3rd …).
// The view returns Borda points (N for 1st … 1 for Nth), first-choice
// shares and how often each item was picked at all.

import { BadRequestException } from '@nestjs/common';
import type { KindDefinitionBase, KindHandler } from './kind-handler';
import { clean, pct } from './kind-handler';

export const RANK_ITEM = '_rank';

export interface RankPollDefinition extends KindDefinitionBase {
  kind: 'rank-poll';
  question: string;
  picks: number;
  items: { id: string; label: string; note?: string }[];
}

export interface RankPollData {
  question: string;
  picks: number;
  items: { id: string; label: string; note?: string; points: number; firstPct: number; pickedPct: number }[];
  submissions: number;
}

export const rankPollKind: KindHandler<RankPollDefinition> = {
  kind: 'rank-poll',

  revealTargets: () => [],

  validate({ def, itemId, raw }) {
    if (itemId !== RANK_ITEM) throw new BadRequestException('Unknown item');
    const ids = clean(raw.order)
      .split('|')
      .map((x) => x.trim())
      .filter(Boolean);
    const allowed = new Set(def.items.map((i) => i.id));
    if (ids.length !== def.picks || new Set(ids).size !== ids.length || ids.some((i) => !allowed.has(i))) {
      throw new BadRequestException(`Please pick exactly ${def.picks} different items in order`);
    }
    return { order: ids.join('|') };
  },

  view({ def, responses }) {
    const all = responses.filter((r) => r.itemId === RANK_ITEM && !r.hidden);
    const points: Record<string, number> = {};
    const first: Record<string, number> = {};
    const picked: Record<string, number> = {};
    def.items.forEach((i) => {
      points[i.id] = 0;
      first[i.id] = 0;
      picked[i.id] = 0;
    });
    for (const r of all) {
      const order = (r.payload.order ?? '').split('|').filter((id) => id in points);
      order.forEach((id, k) => {
        points[id] += def.picks - k;
        picked[id] += 1;
        if (k === 0) first[id] += 1;
      });
    }
    const data: RankPollData = {
      question: def.question,
      picks: def.picks,
      items: def.items.map((i) => ({
        ...i,
        points: points[i.id],
        firstPct: pct(first[i.id], all.length),
        pickedPct: pct(picked[i.id], all.length),
      })),
      submissions: all.length,
    };
    return { data, submitted: all.length };
  },
};
