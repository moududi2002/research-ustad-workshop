// frontend/src/components/class/shared/Avatar.tsx
//
// A round picture of a person: the uploaded one, the one from the main site,
// or the first letters of the name.

'use client';

import { useEffect, useState } from 'react';
import { FiUser } from 'react-icons/fi';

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
  online,
}: {
  userId: string;
  name: string;
  avatar: AvatarInfo | undefined;
  size?: number;
  className?: string;
  // true = green dot, false = grey dot, undefined = no dot.
  online?: boolean;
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

  const dot =
    online === undefined ? null : (
      <span
        data-testid={online ? 'online-dot' : 'offline-dot'}
        aria-label={online ? 'Online' : 'Offline'}
        style={{ width: Math.max(9, size * 0.26), height: Math.max(9, size * 0.26) }}
        className={`absolute bottom-0 right-0 rounded-full ring-2 ring-white ${online ? 'bg-emerald-500' : 'bg-slate-300'}`}
      />
);

const picture = src && !failed ? (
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
  ) : (
  <span
      role="img"
      aria-label={`${name} profile placeholder`}
      data-testid="avatar-placeholder"
      style={{ width: size, height: size }}
      className={`inline-grid shrink-0 select-none place-items-center rounded-full bg-[#F5F8FB] text-[#3A5A78] ring-2 ring-white ${className}`}
    >
    <FiUser
      aria-hidden="true"
      size={Math.max(18, Math.round(size * 0.58))}
    />
  </span>
);

if (online === undefined) return picture;

  return (
    <span className="relative inline-block shrink-0 align-middle">
      {picture}
      {dot}
    </span>
  );
}