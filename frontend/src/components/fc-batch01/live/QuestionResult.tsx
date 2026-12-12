// src/components/fc-batch01/live/QuestionResult.tsx
'use client';

import type {
  IcebreakerQuestionView,
  QuestionResult,
} from '@/data/fc-batch01/live/types';
import { FillBoxes, PercentBars, WordCloud } from './LiveVisuals';

/** Picks the right visual for a question: boxes, bars or word cloud. */
export default function QuestionResultView({
  question,
  result,
  size = 'md',
}: {
  question: IcebreakerQuestionView;
  result?: QuestionResult;
  size?: 'sm' | 'md' | 'lg';
}) {
  if (question.visual === 'cloud') {
    return (
      <WordCloud
        words={result?.kind === 'text' ? result.words : []}
        minSize={size === 'sm' ? 12 : 15}
        maxSize={size === 'sm' ? 30 : size === 'md' ? 44 : 56}
      />
    );
  }
  const percents = result?.kind === 'choice' ? result.percents : undefined;
  if (question.visual === 'boxes') {
    return <FillBoxes options={question.options ?? []} percents={percents} size={size} />;
  }
  return (
    <PercentBars
      options={question.options ?? []}
      percents={percents}
      size={size === 'sm' ? 'sm' : 'md'}
    />
  );
}
