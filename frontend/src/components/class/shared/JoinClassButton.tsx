// frontend/src/components/class/shared/JoinClassButton.tsx
//
// "Join class" for students and teachers. The page never holds the live-class
// link (no href to copy): only when the button is pressed is the link asked
// from the server, and the class opens in a new tab.

'use client';

import { useState } from 'react';

import { apiError } from '@/lib/class/classApi';
import { getClassJoinUrl } from '@/lib/class/classRoutineApi';

export default function JoinClassButton({
  sessionId,
  className,
  children,
}: {
  sessionId: string;
  className: string;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const join = async () => {
    setBusy(true);
    setError('');
    // Opened now, inside the click, so the browser does not block it.
    const tab = window.open('about:blank', '_blank');
    try {
      const url = await getClassJoinUrl(sessionId);
      if (tab) {
        tab.opener = null;
        tab.location.replace(url);
      } else {
        window.location.assign(url);
      }
    } catch (e) {
      tab?.close();
      setError(apiError(e, 'Could not open the class. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" onClick={join} disabled={busy} className={`${className} disabled:opacity-60`}>
        {children}
      </button>
      {error && (
        <span role="alert" className="text-xs font-semibold text-red-600">
          {error}
        </span>
      )}
    </span>
  );
}
