// src/components/fc-batch01/deck/DeckControls.tsx
'use client';

import { useTheme } from '../theme/ClassroomTheme';
import {
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiFileText,
  FiGrid,
  FiMaximize,
  FiMinimize,
  FiMoon,
  FiSun,
  FiX,
} from 'react-icons/fi';
import { cn } from '@/lib/utils';
import { useMounted } from './useMounted';

interface Props {
  index: number;
  total: number;
  label: string;
  /** time spent on this slide, shown after the slide number */
  clock?: React.ReactNode;
  fullscreen: boolean;
  notesOpen: boolean;
  printHref?: string;
  onPrev: () => void;
  onNext: () => void;
  onExit: () => void;
  onOverview: () => void;
  onNotes: () => void;
  onFullscreen: () => void;
}

export default function DeckControls({
  index,
  total,
  label,
  clock,
  fullscreen,
  notesOpen,
  printHref,
  onPrev,
  onNext,
  onExit,
  onOverview,
  onNotes,
  onFullscreen,
}: Props) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <div className="absolute inset-x-0 bottom-3 z-30 flex justify-center px-2">
      <div className="flex items-center gap-0.5 rounded-full border border-border bg-surface/90 px-1.5 py-1.5 shadow-lg backdrop-blur-md">
        <Btn label="Exit (Esc)" onClick={onExit}>
          <FiX />
        </Btn>
        <Sep />
        <Btn label="Previous (←)" onClick={onPrev} disabled={index === 0}>
          <FiChevronLeft />
        </Btn>
        <div className="flex min-w-[92px] flex-col items-center px-2 leading-tight sm:min-w-[150px]">
          <span className="font-mono text-[12px] font-semibold tabular-nums text-foreground">
            {index + 1} <span className="text-foreground-subtle">/ {total}</span>
          </span>
          <span className="hidden max-w-[150px] truncate text-[10.5px] text-foreground-subtle sm:block">{label}</span>
        </div>
        <Btn label="Next (→)" onClick={onNext} disabled={index === total - 1}>
          <FiChevronRight />
        </Btn>
        {clock}
        <Sep />
        <Btn label="Overview (O)" onClick={onOverview}>
          <FiGrid />
        </Btn>
        <Btn label="Presenter notes (N)" onClick={onNotes} active={notesOpen}>
          <FiFileText />
        </Btn>
        {printHref && (
          <a
            href={printHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open printable PDF view"
            title="PDF / print view"
            className="hidden h-9 w-9 items-center justify-center rounded-full text-foreground-muted transition-colors hover:bg-accent-soft hover:text-accent sm:flex [&_svg]:h-4 [&_svg]:w-4"
          >
            <FiDownload />
          </a>
        )}
        <Btn label={isDark ? 'Light mode' : 'Dark mode'} onClick={() => setTheme(isDark ? 'light' : 'dark')}>
          {isDark ? <FiSun /> : <FiMoon />}
        </Btn>
        <Btn label={fullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'} onClick={onFullscreen}>
          {fullscreen ? <FiMinimize /> : <FiMaximize />}
        </Btn>
      </div>
    </div>
  );
}

function Sep() {
  return <span aria-hidden className="mx-1 h-5 w-px bg-border" />;
}

function Btn({
  label,
  onClick,
  disabled,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-full transition-colors [&_svg]:h-4 [&_svg]:w-4',
        disabled
          ? 'cursor-not-allowed text-foreground-subtle/40'
          : active
            ? 'bg-accent text-white'
            : 'text-foreground-muted hover:bg-accent-soft hover:text-accent',
      )}
    >
      {children}
    </button>
  );
}
