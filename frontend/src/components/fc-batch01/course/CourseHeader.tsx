// src/components/fc-batch01/course/CourseHeader.tsx
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTheme } from '../theme/ClassroomTheme';
import { FiArrowLeft, FiMoon, FiSun } from 'react-icons/fi';
import { useMounted } from '../deck/useMounted';

export default function CourseHeader() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/class/classroom" className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
          <Image src="/RU_logo.png" alt="Research Ustad" width={30} height={30} className="rounded-md" />
          <span className="hidden sm:inline">Research Ustad Classes</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/class/classroom"
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground-muted transition-colors hover:border-accent! hover:text-accent"
          >
            <FiArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Classroom
          </Link>
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-foreground-muted hover:text-accent"
          >
            {isDark ? <FiSun className="h-4 w-4" /> : <FiMoon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
