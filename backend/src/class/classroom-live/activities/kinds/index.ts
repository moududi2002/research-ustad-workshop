// backend/src/class/classroom-live/activities/kinds/index.ts
//
// Registry of plug-in activity kinds. To add a kind: write
// `<name>.kind.ts` implementing KindHandler, add its definition type to
// PluginDefinition and register the handler below.

import type { KindDefinitionBase, KindHandler } from './kind-handler';
import { mindMeterKind, type MindMeterDefinition } from './mind-meter.kind';
import { humanClassifierKind, type HumanClassifierDefinition } from './human-classifier.kind';
import { experimentBuilderKind, type ExperimentBuilderDefinition } from './experiment-builder.kind';
import { rankPollKind, type RankPollDefinition } from './rank-poll.kind';
import { promptBuilderKind, type PromptBuilderDefinition } from './prompt-builder.kind';
import { groupFormKind, type GroupFormDefinition } from './group-form.kind';
import { surveyKind, type SurveyDefinition } from './survey.kind';
import { cardWallKind, type CardWallDefinition } from './card-wall.kind';

export type PluginDefinition =
  | MindMeterDefinition
  | HumanClassifierDefinition
  | ExperimentBuilderDefinition
  | RankPollDefinition
  | PromptBuilderDefinition
  | GroupFormDefinition
  | SurveyDefinition
  | CardWallDefinition;
export type PluginKind = PluginDefinition['kind'];

const HANDLERS: Record<PluginKind, KindHandler<KindDefinitionBase>> = {
  'mind-meter': mindMeterKind as unknown as KindHandler<KindDefinitionBase>,
  'human-classifier': humanClassifierKind as unknown as KindHandler<KindDefinitionBase>,
  'experiment-builder': experimentBuilderKind as unknown as KindHandler<KindDefinitionBase>,
  'rank-poll': rankPollKind as unknown as KindHandler<KindDefinitionBase>,
  'prompt-builder': promptBuilderKind as unknown as KindHandler<KindDefinitionBase>,
  'group-form': groupFormKind as unknown as KindHandler<KindDefinitionBase>,
  survey: surveyKind as unknown as KindHandler<KindDefinitionBase>,
  'card-wall': cardWallKind as unknown as KindHandler<KindDefinitionBase>,
};

export function isPluginDefinition(def: { kind: string }): def is PluginDefinition {
  return def.kind in HANDLERS;
}

export function kindHandler(kind: string): KindHandler<KindDefinitionBase> | undefined {
  return (HANDLERS as Record<string, KindHandler<KindDefinitionBase>>)[kind];
}

export type { KindHandler, KindDefinitionBase } from './kind-handler';
export type { MindMeterDefinition, MindMeterData } from './mind-meter.kind';
export type { HumanClassifierDefinition, HumanClassifierData } from './human-classifier.kind';
export type { ExperimentBuilderDefinition, ExperimentBuilderData, ExperimentDataset } from './experiment-builder.kind';
export type { RankPollDefinition, RankPollData } from './rank-poll.kind';
export type { PromptBuilderDefinition, PromptBuilderData } from './prompt-builder.kind';
export type { SurveyDefinition, SurveyData } from './survey.kind';
export type { CardWallDefinition, CardWallData } from './card-wall.kind';
export type { GroupFormDefinition, GroupFormData, GroupFormField } from './group-form.kind';
