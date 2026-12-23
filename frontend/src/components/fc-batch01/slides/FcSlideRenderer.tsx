// src/components/fc-batch01/slides/FcSlideRenderer.tsx
'use client';

import type { FcSlide } from '@/data/fc-batch01/types';
import { Cover, Outcomes, Section, Speakers } from './layouts/IntroSlides';
import {
  CaseStudy,
  Compare,
  Definition,
  Pillars,
  StatChart,
  Taxonomy,
} from './layouts/ConceptSlides';
import { AiUse, Ethics, Finer, Quality, Video, Workflow } from './layouts/QualitySlides';
import {
  Challenges,
  Closing,
  Mistakes,
  Opportunities,
  References,
  Roadmap,
  Takeaways,
  ThreePass,
} from './layouts/GrowthSlides';
import { ActivitySort } from './layouts/activities/Activity1Slide';
import { ActivityFiner } from './layouts/activities/Activity2Slide';
import { ActivityGoal } from './layouts/activities/Activity3Slide';
import { Icebreaker } from './layouts/IcebreakerSlideView';
import Class02Renderer, { isClass02Slide } from './layouts/class-02/Class02Renderer';
import Class03Renderer, { isClass03Slide } from './layouts/class-03/Class03Renderer';
import Class04Renderer, { isClass04Slide } from './layouts/class-04/Class04Renderer';
import UsaRenderer from '@/components/usa-undergrad/UsaRenderer';
import Class05Renderer, { isClass05Slide } from './layouts/class-05/Class05Renderer';

/** Maps a Batch-01 slide to its layout. Shared by every class deck. */
export default function FcSlideRenderer({ slide }: { slide: FcSlide }) {
  if (isClass02Slide(slide)) return <Class02Renderer slide={slide} />;
  if (isClass03Slide(slide)) return <Class03Renderer slide={slide} />;
  if (isClass04Slide(slide)) return <Class04Renderer slide={slide} />;
  if (isClass05Slide(slide)) return <Class05Renderer slide={slide} />;
  if (slide.kind === 'usa') return <UsaRenderer slide={slide} />;
  switch (slide.kind) {
    case 'cover':
      return <Cover slide={slide} />;
    case 'speakers':
      return <Speakers slide={slide} />;
    case 'outcomes':
      return <Outcomes slide={slide} />;
    case 'icebreaker':
      return <Icebreaker slide={slide} />;
    case 'section':
      return <Section slide={slide} />;
    case 'definition':
      return <Definition slide={slide} />;
    case 'compare':
      return <Compare slide={slide} />;
    case 'activity-sort':
      return <ActivitySort slide={slide} />;
    case 'pillars':
      return <Pillars slide={slide} />;
    case 'case-study':
      return <CaseStudy slide={slide} />;
    case 'stat-chart':
      return <StatChart slide={slide} />;
    case 'taxonomy':
      return <Taxonomy slide={slide} />;
    case 'quality':
      return <Quality slide={slide} />;
    case 'finer':
      return <Finer slide={slide} />;
    case 'activity-finer':
      return <ActivityFiner slide={slide} />;
    case 'workflow':
      return <Workflow slide={slide} />;
    case 'video':
      return <Video slide={slide} />;
    case 'ethics':
      return <Ethics slide={slide} />;
    case 'ai-use':
      return <AiUse slide={slide} />;
    case 'challenges':
      return <Challenges slide={slide} />;
    case 'three-pass':
      return <ThreePass slide={slide} />;
    case 'mistakes':
      return <Mistakes slide={slide} />;
    case 'opportunities':
      return <Opportunities slide={slide} />;
    case 'roadmap':
      return <Roadmap slide={slide} />;
    case 'activity-goal':
      return <ActivityGoal slide={slide} />;
    case 'takeaways':
      return <Takeaways slide={slide} />;
    case 'closing':
      return <Closing slide={slide} />;
    case 'references':
      return <References slide={slide} />;
    default: {
      const _never: never = slide;
      void _never;
      return null;
    }
  }
}
