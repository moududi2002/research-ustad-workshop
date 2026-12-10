// frontend/src/lib/class/useChatUnread.ts
//
// Number of conversations with something new, for the badge in the menu.

'use client';

import { useEffect, useState } from 'react';

import { CHAT_CHANGED, getChatUnread } from './classAccountApi';

const POLL_MS = 45_000;

export function useChatUnread(enabled: boolean): number {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;

    let stopped = false;

    const load = () => {
      // A failed check is not worth showing: the badge keeps its last value.
      getChatUnread()
        .then((n) => !stopped && setUnread(n))
        .catch(() => undefined);
    };

    load();

    const timer = window.setInterval(load, POLL_MS);

    window.addEventListener(CHAT_CHANGED, load);
    window.addEventListener('focus', load);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener(CHAT_CHANGED, load);
      window.removeEventListener('focus', load);
    };
  }, [enabled]);

  return unread;
}