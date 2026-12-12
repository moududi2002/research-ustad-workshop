// src/components/fc-batch01/theme/ClassroomTheme.tsx
//
// Light/dark theme of the classroom pages. The class site used next-themes
// on <html>; inside the LMS the theme lives on the classroom wrapper only,
// so the rest of the LMS never changes. Same API as next-themes' useTheme.
'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';
const KEY = 'ru-classroom-theme';

const Ctx = createContext<{ resolvedTheme: Theme; theme: Theme; setTheme: (t: Theme) => void }>({
  resolvedTheme: 'light',
  theme: 'light',
  setTheme: () => {},
});

export function useTheme() {
  return useContext(Ctx);
}

export default function ClassroomScope({
  fontClass,
  className = 'min-h-screen',
  children,
}: {
  fontClass: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState<Theme>('light');

  useEffect(() => {
    try {
      if (window.localStorage.getItem(KEY) === 'dark') setThemeState('dark');
    } catch {
      // storage blocked: stay light
    }
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    try {
      window.localStorage.setItem(KEY, t);
    } catch {
      // ignore
    }
  }, []);

  return (
    <Ctx.Provider value={{ resolvedTheme: theme, theme, setTheme }}>
      <div className={`ru-classroom ${theme === 'dark' ? 'dark' : ''} ${fontClass} ${className}`}>{children}</div>
    </Ctx.Provider>
  );
}
