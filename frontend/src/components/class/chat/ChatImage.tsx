// frontend/src/components/class/chat/ChatImage.tsx
//
// A picture inside a conversation. Fetched with the login cookie (only the
// two people can see it). Click: bigger view.

'use client';

import { useEffect, useState } from 'react';
import { FiX } from 'react-icons/fi';

import { chatImageUrl } from '@/lib/class/classAccountApi';

export default function ChatImage({ id, onLoad }: { id: string; onLoad?: () => void }) {
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);
  const [big, setBig] = useState(false);

  useEffect(() => {
    let active = true;

    setSrc('');
    setFailed(false);

    chatImageUrl(id)
      .then((url) => active && setSrc(url))
      .catch(() => active && setFailed(true));

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!big) return undefined;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBig(false);
    };

    document.addEventListener('keydown', onKey);

    return () => document.removeEventListener('keydown', onKey);
  }, [big]);

  if (failed) return <p className="text-xs italic opacity-70">The picture could not be loaded.</p>;

  if (!src) return <div className="h-32 w-48 animate-pulse rounded-xl bg-slate-200/60" aria-label="Loading picture" />;

  return (
    <>
      <button type="button" onClick={() => setBig(true)} aria-label="Open the picture" className="block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Sent picture"
          data-testid="chat-image"
          onLoad={onLoad}
          className="max-h-64 max-w-full rounded-xl object-cover"
        />
      </button>

      {big && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Picture"
          data-testid="chat-image-big"
          onClick={() => setBig(false)}
          className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-4"
        >
          <button type="button" onClick={() => setBig(false)} aria-label="Close the picture" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-slate-800">
            <FiX aria-hidden="true" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="Sent picture, large" onClick={(e) => e.stopPropagation()} className="max-h-[90vh] max-w-[95vw] rounded-lg object-contain" />
        </div>
      )}
    </>
  );
}