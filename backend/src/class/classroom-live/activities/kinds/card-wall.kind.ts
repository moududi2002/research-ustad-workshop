// backend/src/class/classroom-live/activities/kinds/card-wall.kind.ts
//
// Card wall: every phone sends up to `maxCards` short cards that appear on
// the slide. Used for "My next 3 actions" (one card, three fields) and for
// the final Q&A (up to three questions, with votes; the presenter marks a
// question as answered through "reveal").
//
// Response items: 'c1' … 'cN' = the phone's cards, 'v-<card id>' = its vote.

import { BadRequestException } from '@nestjs/common';
import type { KindAdminCard, KindDefinitionBase, KindHandler } from './kind-handler';
import { clean, requireText } from './kind-handler';

const CARD_RE = /^c([1-9])$/;
const VOTE_RE = /^v-([a-f0-9]{24})$/;
const NAME_MAX = 30;

export interface CardWallDefinition extends KindDefinitionBase {
  kind: 'card-wall';
  prompt: string;
  fields: { id: string; label: string; max: number; placeholder?: string }[];
  /** cards one phone may send */
  maxCards: number;
  /** phones may vote for each other's cards */
  votes: boolean;
}

export interface CardWallData {
  prompt: string;
  fields: CardWallDefinition['fields'];
  maxCards: number;
  votes: boolean;
  cards: {
    id: string;
    name: string;
    values: Record<string, string>;
    votes: number;
    answered: boolean;
    createdAt: string;
  }[];
  resultsHidden: boolean;
}

export const cardWallKind: KindHandler<CardWallDefinition> = {
  kind: 'card-wall',
  configurable: true,
  revealsResponses: true,

  revealTargets: () => [],
  isCard: (itemId) => CARD_RE.test(itemId),
  voteTarget: (itemId) => VOTE_RE.exec(itemId)?.[1] ?? null,

  validate({ def, itemId, raw }) {
    if (def.votes && VOTE_RE.test(itemId)) return {};
    const n = Number(CARD_RE.exec(itemId)?.[1] ?? 0);
    if (!n || n > def.maxCards) throw new BadRequestException('Unknown item');

    const name = clean(raw.name);
    if (name.length > NAME_MAX) throw new BadRequestException(`Please shorten your name (max ${NAME_MAX})`);
    const out: Record<string, string> = { name };
    for (const f of def.fields) out[f.id] = requireText(raw, f.id, f.label, 2, f.max);
    return out;
  },

  view({ def, responses, revealed }) {
    const votes = new Map<string, number>();
    for (const r of responses) {
      const target = VOTE_RE.exec(r.itemId)?.[1];
      if (target) votes.set(target, (votes.get(target) ?? 0) + 1);
    }
    const sent = responses.filter((r) => CARD_RE.test(r.itemId));
    const split = (payload: Record<string, string>) => {
      const { name, ...values } = payload;
      return { name: name ?? '', values };
    };

    const data: CardWallData = {
      prompt: def.prompt,
      fields: def.fields,
      maxCards: def.maxCards,
      votes: def.votes,
      cards: sent
        .filter((r) => !r.hidden)
        .map((r) => ({
          id: r.id,
          ...split(r.payload),
          votes: votes.get(r.id) ?? 0,
          answered: revealed.includes(r.id),
          createdAt: r.createdAt,
        })),
      resultsHidden: false,
    };
    const cards: KindAdminCard[] = sent.map((r) => ({
      id: r.id,
      ...split(r.payload),
      createdAt: r.createdAt,
      hidden: r.hidden,
    }));
    return { data, cards, submitted: new Set(sent.map((r) => r.clientToken)).size };
  },

  hideResults(data) {
    return { ...(data as CardWallData), cards: [], resultsHidden: true } satisfies CardWallData;
  },
};
