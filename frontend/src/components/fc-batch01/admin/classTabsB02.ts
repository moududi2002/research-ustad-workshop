// src/components/fc-batch01/admin/classTabsB02.ts
//
// Classroom Management tabs of Research Foundation Course-2026 · Batch-02:
// the Batch-01 tabs (classTabs.ts) re-pointed to the Batch-02 slides, slugs
// and student pages. Server-side module, like classTabs.ts.

import { B02_BASE, B02_CLASSES } from '@/data/rfc-2026-batch-02';
import { CLASSES, type Tab } from './classTabs';

const B01_TABS = new Map(CLASSES.flatMap((c) => c.tabs).map((t) => [t.slug.replace(/^fc-batch01-/, ''), t]));

// The live slide of a slide, if any: { slug, joinPath }.
function liveOf(slide: unknown): { slug: string; joinPath: string } | null {
  const s = slide as { slug?: unknown; joinPath?: unknown; live?: { slug?: unknown; joinPath?: unknown } };
  const l = s.live ?? s;
  return typeof l?.slug === 'string' && typeof l?.joinPath === 'string' ? { slug: l.slug, joinPath: l.joinPath } : null;
}

export const B02_CLASS_TABS: { id: string; label: string; tabs: Tab[] }[] = B02_CLASSES.map((c) => {
  const tabs: Tab[] = [];
  c.slides.forEach((slide, i) => {
    const live = liveOf(slide);
    const b01 = live && B01_TABS.get(live.slug.replace(/^rfc2026-b02-/, ''));
    if (!live || !b01 || tabs.some((t) => t.slug === live.slug)) return;
    const asIcebreaker = tabs.length === 0 && b01.id !== 'ice';
    tabs.push({
      ...b01,
      id: asIcebreaker ? 'ice' : b01.id,
      label: asIcebreaker ? 'Ice-breaker' : b01.label,
      title: asIcebreaker ? `${c.label} · Ice-breaker · FINER Check` : b01.title,
      slug: live.slug,
      joinPath: live.joinPath,
      slideHref: `${B02_BASE}/${c.slug}#${i + 1}`,
    });
  });
  return { id: c.slug, label: c.label, tabs };
});
