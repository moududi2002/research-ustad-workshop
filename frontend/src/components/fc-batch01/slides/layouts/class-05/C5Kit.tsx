// src/components/fc-batch01/slides/layouts/class-05/C5Kit.tsx
'use client';

// Small building blocks shared by the Session 05 layouts: icon map, tool
// monograms (brand-neutral — no third-party logos), a copy button and a
// live-activity frame wrapper.

import { useState } from 'react';
import {
  FiAlertTriangle,
  FiAward,
  FiBookOpen,
  FiCheck,
  FiCheckCircle,
  FiCopy,
  FiEdit3,
  FiExternalLink,
  FiFileText,
  FiFolder,
  FiGlobe,
  FiLayers,
  FiLink,
  FiList,
  FiMessageSquare,
  FiSearch,
  FiShare2,
  FiShield,
  FiTarget,
  FiTool,
  FiType,
  FiUser,
  FiZap,
} from 'react-icons/fi';
import type { IconType } from 'react-icons';
import type { C5Icon, C5Tool } from '@/data/fc-batch01/class-05/slide-types';
import { cn } from '@/lib/utils';

const MAP: Record<C5Icon, IconType> = {
  bulb: FiZap,
  target: FiTarget,
  search: FiSearch,
  book: FiBookOpen,
  list: FiList,
  edit: FiEdit3,
  type: FiType,
  folder: FiFolder,
  shield: FiShield,
  tool: FiTool,
  user: FiUser,
  share: FiShare2,
  check: FiCheckCircle,
  alert: FiAlertTriangle,
  message: FiMessageSquare,
  layers: FiLayers,
  globe: FiGlobe,
  file: FiFileText,
  award: FiAward,
  link: FiLink,
};

export function C5Glyph({ name, className }: { name: C5Icon | string; className?: string }) {
  const I = MAP[name as C5Icon] ?? FiTool;
  return <I className={className} aria-hidden />;
}

/** Research Ustad palette. */
export const C5 = {
  primary: '#3A5A78',
  secondary: '#C99589',
  support: '#333456',
  light: '#F5F8FB',
  soft: '#5E7F99',
  good: '#2F7D62',
  bad: '#B0574A',
  warn: '#B8862F',
} as const;

export const toneColor = (t: C5Tool['tone']) => (t === 'secondary' ? C5.secondary : t === 'support' ? C5.support : t === 'soft' ? C5.soft : C5.primary);

/** Rounded monogram standing in for a tool’s logo. */
export function ToolMono({ tool, size = 44 }: { tool: Pick<C5Tool, 'name' | 'tone'>; size?: number }) {
  const letters = tool.name
    .split(/[\s/]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-xl font-serif font-semibold text-white shadow-sm"
      style={{ width: size, height: size, background: toneColor(tool.tone), fontSize: size * 0.38 }}
      aria-hidden
    >
      {letters}
    </span>
  );
}

export function hostOf(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Tool name + description + official link. */
export function ToolCard({ tool, className, compact }: { tool: C5Tool; className?: string; compact?: boolean }) {
  return (
    <div className={cn('flex items-start gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-sm', className)}>
      <ToolMono tool={tool} size={compact ? 38 : 44} />
      <div className="min-w-0">
        <p className={cn('font-semibold leading-tight', compact ? 'text-[15.5px]' : 'text-[17px]')}>{tool.name}</p>
        <p className="mt-0.5 text-[12.5px] leading-snug text-foreground-muted">{tool.what}</p>
        <a
          href={tool.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-accent hover:underline"
        >
          {hostOf(tool.url)} <FiExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}

/** Copies text to the clipboard; shows a tick for 1.5 s. */
export function CopyButton({ text, label = 'Copy', disabled }: { text: string; label?: string; disabled?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(
          () => {
            setDone(true);
            window.setTimeout(() => setDone(false), 1500);
          },
          () => undefined,
        );
      }}
      className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-[11.5px] font-semibold text-foreground-muted hover:border-accent! hover:text-accent disabled:opacity-40"
    >
      {done ? <FiCheck className="h-3 w-3 text-[#2F7D62]" /> : <FiCopy className="h-3 w-3" />}
      {done ? 'Copied' : label}
    </button>
  );
}

/** Small numbered heading used inside cards. */
export function CardLabel({ children, tone = 'accent', className }: { children: React.ReactNode; tone?: 'accent' | 'good' | 'bad' | 'muted'; className?: string }) {
  return (
    <p
      className={cn(
        'text-[12px] font-bold uppercase tracking-[0.14em]',
        tone === 'accent' && 'text-accent',
        tone === 'good' && 'text-[#2F7D62]',
        tone === 'bad' && 'text-[#B0574A]',
        tone === 'muted' && 'text-foreground-subtle',
        className,
      )}
    >
      {children}
    </p>
  );
}
