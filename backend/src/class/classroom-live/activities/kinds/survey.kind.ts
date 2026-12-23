// backend/src/class/classroom-live/activities/kinds/survey.kind.ts
//
// Survey: one or more multiple-choice questions, answered once per phone.
// Only totals leave the server, never what one phone answered, so it is safe
// for personal questions such as a family budget.

import { BadRequestException } from '@nestjs/common';
import { toPercents } from '../percents';
import type { KindDefinitionBase, KindHandler } from './kind-handler';
import { requireChoice } from './kind-handler';

export const SURVEY_ITEM = '_survey';

export interface SurveyDefinition extends KindDefinitionBase {
  kind: 'survey';
  questions: { id: string; label: string; options: { id: string; label: string }[] }[];
}

export interface SurveyData {
  questions: {
    id: string;
    label: string;
    options: { id: string; label: string; count: number; pct: number }[];
  }[];
  submissions: number;
  /** true: answers are being collected and the totals are held back */
  resultsHidden: boolean;
}

export const surveyKind: KindHandler<SurveyDefinition> = {
  kind: 'survey',
  configurable: true,

  revealTargets: () => [],

  validate({ def, itemId, raw }) {
    if (itemId !== SURVEY_ITEM) throw new BadRequestException('Unknown item');
    return Object.fromEntries(
      def.questions.map((q) => [q.id, requireChoice(raw, q.id, q.label, q.options.map((o) => o.id))]),
    );
  },

  view({ def, responses }) {
    const all = responses.filter((r) => r.itemId === SURVEY_ITEM && !r.hidden);
    const data: SurveyData = {
      questions: def.questions.map((q) => {
        const count: Record<string, number> = Object.fromEntries(q.options.map((o) => [o.id, 0]));
        for (const r of all) {
          const v = r.payload[q.id];
          if (v in count) count[v] += 1;
        }
        const pct = toPercents(q.options.map((o) => o.id), count);
        return {
          id: q.id,
          label: q.label,
          options: q.options.map((o) => ({ ...o, count: count[o.id], pct: pct[o.id] })),
        };
      }),
      submissions: all.length,
      resultsHidden: false,
    };
    return { data, submitted: all.length };
  },

  hideResults(data) {
    const d = data as SurveyData;
    return {
      ...d,
      questions: d.questions.map((q) => ({ ...q, options: q.options.map((o) => ({ ...o, count: 0, pct: 0 })) })),
      resultsHidden: true,
    } satisfies SurveyData;
  },
};
