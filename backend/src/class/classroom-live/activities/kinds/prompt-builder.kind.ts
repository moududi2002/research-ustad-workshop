// backend/src/class/classroom-live/activities/kinds/prompt-builder.kind.ts
//
// Prompt builder: a prompt is split into slots (role, context, task …).
// Every phone picks one option per slot. The slide assembles the “class
// prompt” from the most popular option in each slot. When the presenter
// reveals the key, each option shows its quality (good / weak / risky)
// and why, and the class prompt gets a quality score.

import { BadRequestException } from '@nestjs/common';
import type { KindDefinitionBase, KindHandler } from './kind-handler';
import { pct, requireChoice } from './kind-handler';

export const PROMPT_ITEM = '_prompt';
export const PROMPT_KEY = '_key';

export type PromptQuality = 'good' | 'weak' | 'risky';

export interface PromptBuilderDefinition extends KindDefinitionBase {
  kind: 'prompt-builder';
  scenario: string;
  slots: {
    id: string;
    label: string;
    hint: string;
    options: { id: string; text: string; quality: PromptQuality; why: string }[];
  }[];
}

export interface PromptBuilderData {
  scenario: string;
  slots: {
    id: string;
    label: string;
    hint: string;
    options: { id: string; text: string; pct: number; quality?: PromptQuality; why?: string }[];
    /** most-picked option (ties → first in list); null with no answers */
    top: string | null;
  }[];
  /** % of slots where the class picked a “good” option — only with the key */
  classScore?: number;
  keyRevealed: boolean;
  submissions: number;
}

export const promptBuilderKind: KindHandler<PromptBuilderDefinition> = {
  kind: 'prompt-builder',

  revealTargets: () => [{ id: PROMPT_KEY, label: 'Prompt quality key' }],

  validate({ def, itemId, raw }) {
    if (itemId !== PROMPT_ITEM) throw new BadRequestException('Unknown item');
    const out: Record<string, string> = {};
    for (const s of def.slots) {
      out[s.id] = requireChoice(raw, s.id, s.label, s.options.map((o) => o.id));
    }
    return out;
  },

  view({ def, responses, revealed }) {
    const all = responses.filter((r) => r.itemId === PROMPT_ITEM && !r.hidden);
    const keyRevealed = revealed.includes(PROMPT_KEY);
    let good = 0;
    const slots = def.slots.map((s) => {
      const counts = s.options.map((o) => all.filter((r) => r.payload[s.id] === o.id).length);
      const max = Math.max(0, ...counts);
      const top = all.length && max > 0 ? s.options[counts.indexOf(max)].id : null;
      if (top && s.options.find((o) => o.id === top)?.quality === 'good') good += 1;
      return {
        id: s.id,
        label: s.label,
        hint: s.hint,
        top,
        options: s.options.map((o, i) => ({
          id: o.id,
          text: o.text,
          pct: pct(counts[i], all.length),
          ...(keyRevealed ? { quality: o.quality, why: o.why } : {}),
        })),
      };
    });
    const data: PromptBuilderData = {
      scenario: def.scenario,
      slots,
      ...(keyRevealed && all.length ? { classScore: pct(good, def.slots.length) } : {}),
      keyRevealed,
      submissions: all.length,
    };
    return { data, submitted: all.length };
  },
};
