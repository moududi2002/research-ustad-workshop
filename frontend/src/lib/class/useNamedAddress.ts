// frontend/src/lib/class/useNamedAddress.ts
//
// Older links and bookmarks have an id in the address. They still open; this
// only puts the name there (/class/teacher/assignments/<name>). The page is
// not loaded again, so a video or a half written form stays as it is.

'use client';

import { useEffect } from 'react';

export const isIdParam = (value: string) => /^[a-f0-9]{24}$/i.test(value);

export function useNamedAddress(param: string, slug?: string | null) {
  useEffect(() => {
    if (!slug || !isIdParam(param)) return;

    const { pathname, search, hash } = window.location;

    if (pathname.includes(param)) {
      window.history.replaceState(null, '', pathname.replace(param, slug) + search + hash);
    }
  }, [param, slug]);
}
