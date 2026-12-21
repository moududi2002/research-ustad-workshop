// backend/src/class/classroom-live/activities/kinds/group-form.kind.ts
//
// Configurable group form: the definition lists typed fields (text,
// choice, multi, link). Each group submits once from one phone; the view
// returns every visible submission plus per-option counts for choice and
// multi fields, so a slide can show a board and a summary. Reusable for
// any “groups fill in a structured worksheet” activity.

import { BadRequestException } from '@nestjs/common';
import type { KindAdminCard, KindDefinitionBase, KindHandler } from './kind-handler';
import { clean, requireChoice, requireMulti, requireText, splitMulti } from './kind-handler';

export const FORM_ITEM = '_form';

interface FieldBase {
  id: string;
  label: string;
  hint?: string;
  /** optional section heading shown on the phone */
  section?: string;
}
export type GroupFormField =
  | (FieldBase & { type: 'text'; min: number; max: number; placeholder?: string; optional?: boolean })
  | (FieldBase & { type: 'link'; optional?: boolean; placeholder?: string })
  | (FieldBase & { type: 'choice'; options: { id: string; label: string }[] })
  | (FieldBase & { type: 'multi'; options: { id: string; label: string }[]; min: number });

export interface GroupFormDefinition extends KindDefinitionBase {
  kind: 'group-form';
  intro: string;
  /** field used as the card title (normally the group name) */
  titleField: string;
  fields: GroupFormField[];
}

export interface GroupFormData {
  intro: string;
  titleField: string;
  fields: GroupFormField[];
  entries: { id: string; values: Record<string, string>; createdAt: string }[];
  /** fieldId → optionId → number of groups */
  counts: Record<string, Record<string, number>>;
  submissions: number;
}

const DOI = /^(?:https?:\/\/(?:dx\.)?doi\.org\/)?10\.\d{4,9}\/\S+$/i;
const URL = /^https?:\/\/[^\s]+\.[^\s]+$/i;

export const groupFormKind: KindHandler<GroupFormDefinition> = {
  kind: 'group-form',

  revealTargets: () => [],

  validate({ def, itemId, raw }) {
    if (itemId !== FORM_ITEM) throw new BadRequestException('Unknown item');
    const out: Record<string, string> = {};
    for (const f of def.fields) {
      if (f.type === 'text') {
        const v = clean(raw[f.id]);
        if (f.optional && !v) continue;
        out[f.id] = requireText(raw, f.id, f.label, f.min, f.max);
      } else if (f.type === 'link') {
        const v = clean(raw[f.id]);
        if (f.optional && !v) continue;
        if (!DOI.test(v) && !URL.test(v)) throw new BadRequestException(`${f.label}: paste a DOI (10.xxxx/…) or a full link`);
        out[f.id] = v.slice(0, 300);
      } else if (f.type === 'choice') {
        out[f.id] = requireChoice(raw, f.id, f.label, f.options.map((o) => o.id));
      } else {
        out[f.id] = requireMulti(raw, f.id, f.label, f.options.map((o) => o.id), f.min);
      }
    }
    return out;
  },

  view({ def, responses }) {
    const all = responses.filter((r) => r.itemId === FORM_ITEM);
    const visible = all.filter((r) => !r.hidden);
    const counts: Record<string, Record<string, number>> = {};
    for (const f of def.fields) {
      if (f.type !== 'choice' && f.type !== 'multi') continue;
      counts[f.id] = Object.fromEntries(f.options.map((o) => [o.id, 0]));
      for (const r of visible) {
        const picked = f.type === 'choice' ? [r.payload[f.id]] : splitMulti(r.payload[f.id]);
        for (const p of picked) if (p in counts[f.id]) counts[f.id][p] += 1;
      }
    }
    const cards: KindAdminCard[] = all.map((r) => {
      const { [def.titleField]: name = '', ...values } = r.payload;
      return { id: r.id, name, values, createdAt: r.createdAt, hidden: r.hidden };
    });
    const data: GroupFormData = {
      intro: def.intro,
      titleField: def.titleField,
      fields: def.fields,
      entries: visible.map((r) => ({ id: r.id, values: r.payload, createdAt: r.createdAt })),
      counts,
      submissions: visible.length,
    };
    return { data, submitted: visible.length, cards };
  },
};
