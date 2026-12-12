// src/components/fc-batch01/slides/layouts/class-03/Class03Renderer.tsx
'use client';

import type { FcSlide } from '@/data/fc-batch01/types';
import type { Class03Slide } from '@/data/fc-batch01/class-03/slide-types';
import { C3Icebreaker, C3Methodology } from './IntroC3';
import { C3Approaches, C3DesignFinder, C3Designs } from './DesignC3';
import { C3Speed } from './SpeedC3';
import { C3Analysis, C3Collection, C3Sampling, C3Variables } from './DataC3';
import { C3Flaw } from './FlawC3';
import { C3Blueprint, C3Quality, C3Repro } from './QualityC3';
import { C3Designer } from './DesignerC3';
import { C3Hypothesis, C3Objectives, C3Problem, C3Proposal, C3Timeline } from './ProposalC3';

export function isClass03Slide(slide: FcSlide): slide is Class03Slide {
  return slide.kind.startsWith('c3-');
}

/** Layouts that only Session 03 uses. */
export default function Class03Renderer({ slide }: { slide: Class03Slide }) {
  switch (slide.kind) {
    case 'c3-icebreaker':
      return <C3Icebreaker slide={slide} />;
    case 'c3-methodology':
      return <C3Methodology slide={slide} />;
    case 'c3-approaches':
      return <C3Approaches slide={slide} />;
    case 'c3-designs':
      return <C3Designs slide={slide} />;
    case 'c3-design-finder':
      return <C3DesignFinder slide={slide} />;
    case 'c3-speed':
      return <C3Speed slide={slide} />;
    case 'c3-sampling':
      return <C3Sampling slide={slide} />;
    case 'c3-collection':
      return <C3Collection slide={slide} />;
    case 'c3-variables':
      return <C3Variables slide={slide} />;
    case 'c3-flaw':
      return <C3Flaw slide={slide} />;
    case 'c3-analysis':
      return <C3Analysis slide={slide} />;
    case 'c3-quality':
      return <C3Quality slide={slide} />;
    case 'c3-repro':
      return <C3Repro slide={slide} />;
    case 'c3-blueprint':
      return <C3Blueprint slide={slide} />;
    case 'c3-designer':
      return <C3Designer slide={slide} />;
    case 'c3-hypothesis':
      return <C3Hypothesis slide={slide} />;
    case 'c3-proposal':
      return <C3Proposal slide={slide} />;
    case 'c3-problem':
      return <C3Problem slide={slide} />;
    case 'c3-objectives':
      return <C3Objectives slide={slide} />;
    case 'c3-timeline':
      return <C3Timeline slide={slide} />;
    default: {
      const _never: never = slide;
      void _never;
      return null;
    }
  }
}
