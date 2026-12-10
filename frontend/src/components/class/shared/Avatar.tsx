// frontend/src/components/class/shared/Avatar.tsx
//
// A round picture of a person: the uploaded one, the one from the main site,
// or the first letters of the name.

'use client';

import { useEffect, useState } from 'react';

import { avatarObjectUrl, type AvatarInfo } from '@/lib/class/classProfileApi';

export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return '?';

  const first = Array.from(words[0])[0] ?? '?';
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';

  return `${first}${last}`.toUpperCase();
}

export default function Avatar({
  userId,
  name,
  avatar,
  size = 40,
  className = '',
}: {
  userId: string;
  name: string;
  avatar: AvatarInfo | undefined;
  size?: number;
  className?: string;
}) {
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);

  const upload = avatar?.kind === 'upload' ? avatar.v : 0;
  const external = avatar?.kind === 'url' ? avatar.url : '';

  useEffect(() => {
    let active = true;

    setFailed(false);
    setSrc('');

    if (upload && userId) {
      avatarObjectUrl(userId, upload)
        .then((url) => active && setSrc(url))
        .catch(() => active && setFailed(true));
    } else if (external) {
      setSrc(external);
    }

    return () => {
      active = false;
    };
  }, [userId, upload, external]);

  const style = { width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) };

  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        data-testid="avatar-img"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full bg-slate-100 object-cover ring-2 ring-white ${className}`}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={name}
      data-testid="avatar-initials"
      style={style}
      className={`inline-grid shrink-0 select-none place-items-center rounded-full bg-[#F0C9BE] font-bold text-[#263D55] ring-2 ring-white ${className}`}
    >
      {initialsOf(name)}
    </span>
  );
}