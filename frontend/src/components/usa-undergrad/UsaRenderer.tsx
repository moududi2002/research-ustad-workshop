// src/components/usa-undergrad/UsaRenderer.tsx
'use client';

import type { UsaSlide } from '@/data/usa-undergrad/slides';
import { CommonApp, Decision, Essay, Folders, Suitcase } from './scenes/applying';
import { Instructor } from './scenes/instructor';
import { Cost, Funding, Truth } from './scenes/money';
import { Board, Cover, Route, System, Terms } from './scenes/opening';
import { Deadlines, Demo, Eligible, Fit, Strategy } from './scenes/planning';
import { Checklist, Climb, Interview, Visa, VisaTerms } from './scenes/visa';
import { LiveActions, LiveProfile, LiveQuestions, LiveStart } from './live/LiveSlides';

/** Maps a slide of the USA workshop to its scene. */
export default function UsaRenderer({ slide }: { slide: UsaSlide }) {
  switch (slide.scene) {
    case 'cover': return <Cover slide={slide} />;
    case 'instructor': return <Instructor slide={slide} />;
    case 'board': return <Board slide={slide} />;
    case 'route': return <Route slide={slide} />;
    case 'system': return <System slide={slide} />;
    case 'terms': return <Terms slide={slide} />;
    case 'eligible': return <Eligible slide={slide} />;
    case 'fit': return <Fit slide={slide} />;
    case 'strategy': return <Strategy slide={slide} />;
    case 'demo': return <Demo slide={slide} />;
    case 'deadlines': return <Deadlines slide={slide} />;
    case 'funding': return <Funding slide={slide} />;
    case 'truth': return <Truth slide={slide} />;
    case 'cost': return <Cost slide={slide} />;
    case 'suitcase': return <Suitcase slide={slide} />;
    case 'commonapp': return <CommonApp slide={slide} />;
    case 'essay': return <Essay slide={slide} />;
    case 'folders': return <Folders slide={slide} />;
    case 'decision': return <Decision slide={slide} />;
    case 'visa': return <Visa slide={slide} />;
    case 'visaterms': return <VisaTerms slide={slide} />;
    case 'interview': return <Interview slide={slide} />;
    case 'checklist': return <Checklist slide={slide} />;
    case 'climb': return <Climb slide={slide} />;
    case 'live-start': return <LiveStart slide={slide} />;
    case 'live-profile': return <LiveProfile slide={slide} />;
    case 'live-actions': return <LiveActions slide={slide} />;
    case 'live-questions': return <LiveQuestions slide={slide} />;
    default: {
      const _never: never = slide;
      void _never;
      return null;
    }
  }
}
