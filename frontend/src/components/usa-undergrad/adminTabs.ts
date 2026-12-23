// src/components/usa-undergrad/adminTabs.ts
//
// Classroom Management of the USA workshop: its live activities and the
// slide list for the slide settings. Server-side module, like classTabs.ts.

import type { Tab } from '@/components/fc-batch01/admin/classTabs';
import { USA_ACTIVITIES, USA_CLASS_SLUG, USA_DECK_PATH } from '@/data/usa-undergrad/activities';
import { USA_SLIDES } from '@/data/usa-undergrad/slides';

const slideOf = (slug: string) => USA_SLIDES.find((s) => 'live' in s && s.live.slug === slug);

export const USA_CLASS_TABS: { id: string; label: string; tabs: Tab[] }[] = [
  {
    id: USA_CLASS_SLUG,
    label: 'Live session',
    tabs: USA_ACTIVITIES.map((a, i) => ({
      id: `act${i + 1}`,
      label: a.label,
      type: 'activity' as const,
      slug: a.slug,
      title: a.label,
      slideHref: `${USA_DECK_PATH}#${slideOf(a.slug)?.id ?? ''}`,
      joinPath: a.joinPath,
    })),
  },
];

export interface DeckSlideInfo {
  id: string;
  label: string;
  minutes: number;
  /** cover: always shown */
  fixed: boolean;
}

export const USA_DECK_SLIDES: DeckSlideInfo[] = USA_SLIDES.map((s, i) => ({
  id: s.id,
  label: s.label,
  minutes: s.minutes,
  fixed: i === 0,
}));
