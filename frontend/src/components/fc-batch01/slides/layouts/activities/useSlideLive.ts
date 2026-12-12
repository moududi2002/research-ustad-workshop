// src/components/fc-batch01/slides/layouts/activities/useSlideLive.ts
'use client';

import type { LiveLink } from '@/data/fc-batch01/types';
import { useActivityLive } from '@/lib/fc-batch01/activity-client';
import { useHasAdminToken, useOrigin } from '@/lib/fc-batch01/useIcebreaker';
import { useIsPrint } from '../../primitives/DeckMode';

/**
 * Connects an activity slide to its live session.
 * `mode` is 'offline' in print/overview, without a live link, or when
 * the backend can't be reached — the slide then works locally as before.
 */
export function useSlideLive(live?: LiveLink) {
  const isPrint = useIsPrint();
  const origin = useOrigin();
  const hasToken = useHasAdminToken();
  const enabled = Boolean(live) && !isPrint;
  const { view, offline, offset } = useActivityLive(live?.slug ?? '', { enabled });

  const mode: 'offline' | 'idle' | 'live' | 'ended' =
    !enabled || offline || !view ? 'offline' : view.status;

  return {
    isPrint,
    view: mode === 'offline' ? null : view,
    mode,
    offsetMs: offset.current,
    /** presenter can drive the session (admin logged in on this browser) */
    canControl: hasToken && mode !== 'offline',
    joinUrl: live && origin ? `${origin}${live.joinPath}` : '',
  };
}
