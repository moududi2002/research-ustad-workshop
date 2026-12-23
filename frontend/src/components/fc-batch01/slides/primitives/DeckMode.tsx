// src/components/fc-batch01/slides/primitives/DeckMode.tsx
'use client';

import { createContext, useContext } from 'react';
import type { FcDeckMeta } from '@/data/fc-batch01/types';

interface DeckModeValue {
  /** 'print' renders every slide fully revealed and without motion. */
  mode: 'present' | 'print';
  meta: FcDeckMeta;
  index: number;
  total: number;
  /** no slide animations (deck setting) */
  calm?: boolean;
  /** admin: every live control, not only the teacher's */
  isAdmin?: boolean;
}

const DeckModeContext = createContext<DeckModeValue | null>(null);

export function DeckModeProvider({
  value,
  children,
}: {
  value: DeckModeValue;
  children: React.ReactNode;
}) {
  return (
    <DeckModeContext.Provider value={value}>{children}</DeckModeContext.Provider>
  );
}

export function useDeckMode(): DeckModeValue {
  const ctx = useContext(DeckModeContext);
  if (!ctx) throw new Error('useDeckMode must be used inside DeckModeProvider');
  return ctx;
}

export function useIsPrint(): boolean {
  return useContext(DeckModeContext)?.mode === 'print';
}
