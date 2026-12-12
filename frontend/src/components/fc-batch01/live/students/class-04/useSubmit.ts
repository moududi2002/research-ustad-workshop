// src/components/fc-batch01/live/students/class-04/useSubmit.ts
'use client';

import { useCallback, useState } from 'react';
import { respondActivity } from '@/lib/fc-batch01/activity-client';
import type { ActivityPublicView } from '@/data/fc-batch01/live/activity-types';

/** One-shot submission shared by the Class 04 phone pages. */
export function useSubmit(
  slug: string,
  token: string,
  itemId: string,
  recordMine: (itemId: string, payload: Record<string, string>, v?: ActivityPublicView) => void,
) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = useCallback(
    async (payload: Record<string, string>) => {
      setBusy(true);
      setError(null);
      try {
        const v = await respondActivity(slug, { itemId, clientToken: token, payload });
        recordMine(itemId, payload, v);
        return true;
      } catch (e) {
        if ((e as { status?: number }).status === 409) {
          recordMine(itemId, payload);
          return true;
        }
        setError(e instanceof Error ? e.message : 'Could not submit');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [slug, token, itemId, recordMine],
  );
  return { submit, busy, error };
}
