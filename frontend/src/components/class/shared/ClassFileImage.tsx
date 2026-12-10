// frontend/src/components/class/shared/ClassFileImage.tsx
//
// Shows an uploaded picture. It is fetched with the login cookie, so only
// people allowed to read the file can see it.

'use client';

import { useEffect, useState } from 'react';

import { imageObjectUrl } from '@/lib/class/classFilesApi';

export default function ClassFileImage({
  id,
  alt,
  className = 'max-h-72 rounded-xl border border-slate-200',
}: {
  id: string;
  alt: string;
  className?: string;
}) {
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url = '';
    let cancelled = false;

    setSrc('');
    setFailed(false);

    imageObjectUrl(id)
      .then((made) => {
        if (cancelled) URL.revokeObjectURL(made);
        else {
          url = made;
          setSrc(made);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  if (failed) {
    return <p className="text-xs text-slate-400">The picture could not be loaded.</p>;
  }

  if (!src) {
    return <div className="h-24 w-40 animate-pulse rounded-xl bg-slate-100" aria-label="Loading picture" />;
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} />;
}