// src/components/fc-batch01/deck/useMounted.ts
'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/** true only after hydration — avoids theme-icon mismatches. */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
