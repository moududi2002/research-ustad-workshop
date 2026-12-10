// frontend/src/components/class/shared/MyProfileContext.tsx
//
// The logged-in person's nickname and picture, for the menu and the chat.
// Loaded once by the shell; the profile page tells it when something changed.

'use client';

import { createContext, useContext, useEffect, useState } from 'react';

import {
  PROFILE_CHANGED,
  getMyProfile,
  type AvatarInfo,
} from '@/lib/class/classProfileApi';

export interface MyPicture {
  nickname: string;
  avatar: AvatarInfo;
}

const EMPTY: MyPicture = { nickname: '', avatar: null };

export const MyProfileContext = createContext<MyPicture>(EMPTY);

export function useMyPicture(): MyPicture {
  return useContext(MyProfileContext);
}

export function useLoadMyPicture(enabled: boolean): MyPicture {
  const [picture, setPicture] = useState<MyPicture>(EMPTY);

  useEffect(() => {
    if (!enabled) return undefined;

    let stopped = false;

    getMyProfile()
      .then((p) => !stopped && setPicture({ nickname: p.nickname, avatar: p.avatar }))
      .catch(() => undefined);

    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<Partial<MyPicture>>).detail ?? {};

      setPicture((current) => ({ ...current, ...detail }));
    };

    window.addEventListener(PROFILE_CHANGED, onChange);

    return () => {
      stopped = true;
      window.removeEventListener(PROFILE_CHANGED, onChange);
    };
  }, [enabled]);

  return picture;
}