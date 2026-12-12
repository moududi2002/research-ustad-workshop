// src/components/fc-batch01/slides/layouts/class-04/Class04Renderer.tsx
'use client';

import type { FcSlide } from '@/data/fc-batch01/types';
import type { Class04Slide } from '@/data/fc-batch01/class-04/slide-types';
import { C4Icebreaker, C4Objectives, C4Speakers } from './IntroC4';
import { C4Ai, C4Nested, C4Opportunities } from './AiC4';
import { C4Dataset, C4Preprocess, C4Python } from './DataC4';
import { C4Experiment, C4Metrics, C4Split } from './ExperimentC4';
import { C4Classifier } from './ClassifierC4';
import { C4Demo } from './DemoC4';
import { C4Cases } from './CasesC4';
import { C4Builder } from './BuilderC4';

export function isClass04Slide(slide: FcSlide): slide is Class04Slide {
  return slide.kind.startsWith('c4-');
}

/** Layouts that only Session 04 uses. */
export default function Class04Renderer({ slide }: { slide: Class04Slide }) {
  switch (slide.kind) {
    case 'c4-speakers':
      return <C4Speakers slide={slide} />;
    case 'c4-objectives':
      return <C4Objectives slide={slide} />;
    case 'c4-icebreaker':
      return <C4Icebreaker slide={slide} />;
    case 'c4-ai':
      return <C4Ai slide={slide} />;
    case 'c4-nested':
      return <C4Nested slide={slide} />;
    case 'c4-opportunities':
      return <C4Opportunities slide={slide} />;
    case 'c4-python':
      return <C4Python slide={slide} />;
    case 'c4-dataset':
      return <C4Dataset slide={slide} />;
    case 'c4-preprocess':
      return <C4Preprocess slide={slide} />;
    case 'c4-experiment':
      return <C4Experiment slide={slide} />;
    case 'c4-split':
      return <C4Split slide={slide} />;
    case 'c4-classifier':
      return <C4Classifier slide={slide} />;
    case 'c4-metrics':
      return <C4Metrics slide={slide} />;
    case 'c4-demo':
      return <C4Demo slide={slide} />;
    case 'c4-cases':
      return <C4Cases slide={slide} />;
    case 'c4-builder':
      return <C4Builder slide={slide} />;
  }
}
