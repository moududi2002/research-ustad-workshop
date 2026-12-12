// src/components/fc-batch01/slides/layouts/class-05/Class05Renderer.tsx
'use client';

import type { FcSlide } from '@/data/fc-batch01/types';
import type { Class05Slide } from '@/data/fc-batch01/class-05/slide-types';
import { C5Icebreaker, C5Objectives, C5Speakers } from './IntroC5';
import { C5Assistants, C5Landscape, C5Prompt, C5Responsible } from './FoundationsC5';
import { C5PromptLab } from './PromptLabC5';
import { C5Graph, C5Notebook, C5ToolView } from './LiteratureC5';
import { C5Citations } from './CitationsC5';
import { C5Profiles, C5Toolbox, C5Writing } from './WritingC5';
import { C5Demo } from './DemoC5';
import { C5Workflow } from './WorkflowC5';

export function isClass05Slide(slide: FcSlide): slide is Class05Slide {
  return slide.kind.startsWith('c5-');
}

/** Layouts that only Session 05 uses. */
export default function Class05Renderer({ slide }: { slide: Class05Slide }) {
  switch (slide.kind) {
    case 'c5-speakers':
      return <C5Speakers slide={slide} />;
    case 'c5-objectives':
      return <C5Objectives slide={slide} />;
    case 'c5-icebreaker':
      return <C5Icebreaker slide={slide} />;
    case 'c5-landscape':
      return <C5Landscape slide={slide} />;
    case 'c5-responsible':
      return <C5Responsible slide={slide} />;
    case 'c5-assistants':
      return <C5Assistants slide={slide} />;
    case 'c5-prompt':
      return <C5Prompt slide={slide} />;
    case 'c5-prompt-lab':
      return <C5PromptLab slide={slide} />;
    case 'c5-tool':
      return <C5ToolView slide={slide} />;
    case 'c5-graph':
      return <C5Graph slide={slide} />;
    case 'c5-notebook':
      return <C5Notebook slide={slide} />;
    case 'c5-citations':
      return <C5Citations slide={slide} />;
    case 'c5-writing':
      return <C5Writing slide={slide} />;
    case 'c5-toolbox':
      return <C5Toolbox slide={slide} />;
    case 'c5-profiles':
      return <C5Profiles slide={slide} />;
    case 'c5-demo':
      return <C5Demo slide={slide} />;
    case 'c5-workflow':
      return <C5Workflow slide={slide} />;
  }
}
