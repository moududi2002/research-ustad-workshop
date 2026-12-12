// src/components/fc-batch01/theme/PresenterAccess.tsx
//
// Tells the live clients whether this user may drive the session, and on
// the class day keeps the presenter's LMS login alive until the class ends.
'use client';

import { useEffect } from 'react';
import { setPresenterAccess } from '@/lib/fc-batch01/icebreaker-client';

const KEEP_ALIVE_MS = 10 * 60 * 1000;

function lmsApi(): string {
  return (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
}

export default function PresenterAccess({ allowed }: { allowed: boolean }) {
  // During render too, so the slides see it on their first effect.
  setPresenterAccess(allowed);

  useEffect(() => {
    setPresenterAccess(allowed);
    if (!allowed) return;

    const ping = () => {
      void fetch(`${lmsApi()}/api/class/classroom/keep-alive`, {
        method: 'POST',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      }).catch(() => {});
    };
    ping();
    const id = setInterval(ping, KEEP_ALIVE_MS);

    return () => {
      clearInterval(id);
      setPresenterAccess(false);
    };
  }, [allowed]);

  return null;
}
