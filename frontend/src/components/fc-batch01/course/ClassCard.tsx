// src/components/fc-batch01/course/ClassCard.tsx
'use client';

import Link from 'next/link';
import { useState } from 'react';
import FilePreviewModal from '@/components/class/shared/FilePreviewModal';
import { motion } from 'framer-motion';
import {
  FiArrowUpRight,
  FiCalendar,
  FiCheck,
  FiDownload,
  FiFileText,
  FiLock,
  FiMic,
} from 'react-icons/fi';
import type { FcClassCard } from '@/data/fc-batch01/types';
import { cn } from '@/lib/utils';

interface ClassAccess {
  canOpen: boolean;
  canDownload: boolean;
  instruction?: { id: string; name: string; size: number } | null;
}

// Inside the LMS the card depends on who is looking:
//   admin   : open + PDF (as on the old class site)
//   teacher : opens only his/her own class, never the PDF; other classes locked
//   student : sees the card but cannot open it; PDF once the class is over
export default function ClassCard({
  item,
  index,
  role,
  access,
}: {
  item: FcClassCard;
  index: number;
  role?: string;
  access?: ClassAccess;
}) {
  const ready = Boolean(item.status === 'available' && item.href);
  const canOpen = access?.canOpen ?? false;
  const canDownload = access?.canDownload ?? false;
  const isStudent = role === 'student';
  const locked = role === 'teacher' && !canOpen;
  // Card drawn in the "ready" style: openable, or a student's ready class.
  const available = ready && !locked && (canOpen || isStudent);
  // Teachers: "View instruction" when the Admin added a .md instruction.
  const instruction = role === 'teacher' && canOpen ? access?.instruction ?? null : null;
  const [preview, setPreview] = useState(false);

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            'flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl font-serif leading-none',
            available ? 'bg-accent text-white shadow-md' : 'bg-surface-muted text-foreground-subtle',
          )}
        >
          <span className="text-[9px] font-sans font-bold uppercase tracking-wider opacity-80">Class</span>
          <span className="text-xl font-semibold">{String(item.number).padStart(2, '0')}</span>
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider',
            available
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
          )}
        >
          {available ? <FiCheck className="h-3 w-3" aria-hidden /> : <FiLock className="h-3 w-3" aria-hidden />}
          {available ? 'Slides ready' : locked ? 'Locked' : 'Coming soon'}
        </span>
      </div>

      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-accent">{item.shortTitle}</p>
      <h3 className="mt-1.5 font-serif text-xl font-semibold leading-snug text-foreground">{item.title}</h3>

      <ul className="mt-4 space-y-1.5">
        {item.topics.map((t) => (
          <li key={t} className="flex items-start gap-2 text-sm leading-snug text-foreground-muted">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/60" />
            {t}
          </li>
        ))}
      </ul>

      <div className="mt-auto space-y-1.5 border-t border-border pt-4 text-xs text-foreground-subtle">
        <p className="flex items-center gap-1.5">
          <FiCalendar className="h-3.5 w-3.5" aria-hidden />
          {item.date} · 8:00 PM (BST)
        </p>
        <p className="flex items-start gap-1.5">
          <FiMic className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            <span className="font-medium text-foreground-muted">{item.keynote}</span> (keynote) ·{' '}
            {item.guest} (guest)
          </span>
        </p>
      </div>
    </>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.25 + index * 0.08 }}
      className="flex flex-col"
    >
      {available ? (
        <div
          className={cn(
            'group relative flex h-full flex-col overflow-hidden rounded-3xl border-2 border-accent/40! bg-surface p-6 shadow-sm transition-all',
            canOpen && 'hover:-translate-y-1 hover:border-accent! hover:shadow-xl',
          )}
        >
          {canOpen && (
            <Link href={item.href!} className="absolute inset-0 z-10" aria-label={`Open Class ${item.number} slides`} />
          )}
          {body}
          <div className="relative z-20 mt-5 flex items-center gap-2">
            {canOpen && (
            <Link
              href={item.href!}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              Open slides
              <FiArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </Link>
            )}
            {canDownload && (
            <a
              href={`${item.href}/print`}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-sm font-medium text-foreground-muted transition-colors hover:border-accent! hover:text-accent',
                !canOpen && 'flex-1 justify-center',
              )}
              aria-label={`Class ${item.number} printable PDF view`}
            >
              <FiDownload className="h-4 w-4" aria-hidden />
              PDF
            </a>
            )}
            {!canOpen && !canDownload && (
              <div className="flex-1 rounded-full border border-dashed border-border py-2.5 text-center text-sm font-medium text-foreground-subtle">
                PDF available after the class
              </div>
            )}
          </div>
          {instruction && (
            <button
              type="button"
              onClick={() => setPreview(true)}
              className="relative z-20 mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-sm font-medium text-foreground-muted transition-colors hover:border-accent! hover:text-accent"
            >
              <FiFileText className="h-4 w-4" aria-hidden />
              View instruction
            </button>
          )}
          {preview && instruction && (
            <FilePreviewModal file={instruction} onClose={() => setPreview(false)} />
          )}
        </div>
      ) : (
        <div
          aria-disabled
          className="relative flex h-full flex-col rounded-3xl border border-dashed border-border bg-surface/60 p-6"
        >
          {body}
          <div className="mt-5 rounded-full border border-dashed border-border py-2.5 text-center text-sm font-medium text-foreground-subtle">
            {locked ? 'Only the assigned teacher can open this class' : 'Slides will be published before the class'}
          </div>
        </div>
      )}
    </motion.div>
  );
}
