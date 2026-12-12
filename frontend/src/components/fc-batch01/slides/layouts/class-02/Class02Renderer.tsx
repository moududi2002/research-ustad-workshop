// src/components/fc-batch01/slides/layouts/class-02/Class02Renderer.tsx
'use client';

import type { FcSlide } from '@/data/fc-batch01/types';
import type { Class02Slide } from '@/data/fc-batch01/class-02/slide-types';
import { C2Areas, C2Funnel, C2Journey, C2Outcomes } from './IntroC2';
import { C2Icebreaker } from './IcebreakerC2';
import { C2LiveQuiz } from './LiveQuizC2';
import { C2GapFlow, C2Gaps, C2ResearchQuestions, C2TopicCheck } from './TopicC2';
import { C2Boolean, C2Databases, C2SearchDemo } from './SearchC2';
import { C2Evaluate, C2Matrix, C2Synthesis, C2WrapUp } from './ReadingC2';
import { C2Detective, C2PaperPack } from './DetectiveC2';

export function isClass02Slide(slide: FcSlide): slide is Class02Slide {
  return slide.kind.startsWith('c2-');
}

/** Layouts that only Session 02 uses. */
export default function Class02Renderer({ slide }: { slide: Class02Slide }) {
  switch (slide.kind) {
    case 'c2-outcomes':
      return <C2Outcomes slide={slide} />;
    case 'c2-icebreaker':
      return <C2Icebreaker slide={slide} />;
    case 'c2-journey':
      return <C2Journey slide={slide} />;
    case 'c2-areas':
      return <C2Areas slide={slide} />;
    case 'c2-funnel':
      return <C2Funnel slide={slide} />;
    case 'c2-live-quiz':
      return <C2LiveQuiz slide={slide} />;
    case 'c2-topic-check':
      return <C2TopicCheck slide={slide} />;
    case 'c2-gaps':
      return <C2Gaps slide={slide} />;
    case 'c2-gap-flow':
      return <C2GapFlow slide={slide} />;
    case 'c2-rq':
      return <C2ResearchQuestions slide={slide} />;
    case 'c2-databases':
      return <C2Databases slide={slide} />;
    case 'c2-boolean':
      return <C2Boolean slide={slide} />;
    case 'c2-search-demo':
      return <C2SearchDemo slide={slide} />;
    case 'c2-evaluate':
      return <C2Evaluate slide={slide} />;
    case 'c2-matrix':
      return <C2Matrix slide={slide} />;
    case 'c2-synthesis':
      return <C2Synthesis slide={slide} />;
    case 'c2-paper-pack':
      return <C2PaperPack slide={slide} />;
    case 'c2-detective':
      return <C2Detective slide={slide} />;
    case 'c2-wrapup':
      return <C2WrapUp slide={slide} />;
    default: {
      const _never: never = slide;
      void _never;
      return null;
    }
  }
}
