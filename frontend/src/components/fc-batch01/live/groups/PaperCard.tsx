// src/components/fc-batch01/live/groups/PaperCard.tsx
'use client';

// One paper of the case file: summary, DOI, preview and download.

import { useState } from 'react';
import { FiBookOpen, FiChevronDown, FiDownload, FiExternalLink } from 'react-icons/fi';
import type { C2Paper } from '@/data/fc-batch01/class-02/slide-types';
import { cn } from '@/lib/utils';
import PaperViewer from './PaperViewer';

export const PAPER_COLORS: Record<string, string> = { P1: '#0f766e', P2: '#d97706', P3: '#4f46e5' };
export const paperColor = (id: string) => PAPER_COLORS[id] ?? '#57534e';

export default function PaperCard({
  paper,
  mine = false,
  reader,
}: {
  paper: C2Paper;
  /** this student reads the paper for the group */
  mine?: boolean;
  /** code names of the group members who read it; '' = nobody yet */
  reader?: string;
}) {
  const [open, setOpen] = useState(false);
  const [viewer, setViewer] = useState(false);
  const color = paperColor(paper.id);

  return (
    <article
      className="overflow-hidden rounded-2xl border bg-surface shadow-sm"
      style={mine ? { borderColor: color, boxShadow: `0 0 0 1px ${color}` } : undefined}
    >
      <div className="px-4 pb-3 pt-3.5">
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className="rounded-full px-2.5 py-0.5 font-bold text-white" style={{ background: color }}>
            {paper.id}
          </span>
          {mine ? (
            <span className="font-bold text-foreground">You read this one</span>
          ) : reader ? (
            <span className="text-foreground-muted">Read by {reader}</span>
          ) : (
            reader === '' && <span className="text-foreground-subtle">Nobody has this one yet</span>
          )}
        </div>
        <h3 className="mt-2 text-[16px] leading-snug">{paper.title}</h3>
        <p className="mt-1 text-[12.5px] text-foreground-muted">
          {paper.short} · {paper.venue}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {paper.pdf ? (
            <>
              <button
                type="button"
                onClick={() => setViewer(true)}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[14px] font-semibold text-white hover:bg-accent-hover"
              >
                <FiBookOpen aria-hidden /> Read here
              </button>
              <a
                href={`${paper.pdf.base}.pdf`}
                download={paper.pdf.fileName}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border px-4 text-[14px] font-semibold hover:border-accent! hover:text-accent"
              >
                <FiDownload aria-hidden /> Download PDF
              </a>
            </>
          ) : (
            paper.freeCopy && (
              <>
                <a
                  href={paper.freeCopy.read}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[14px] font-semibold text-white hover:bg-accent-hover"
                >
                  <FiBookOpen aria-hidden /> Read free
                </a>
                <a
                  href={paper.freeCopy.pdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border px-4 text-[14px] font-semibold hover:border-accent! hover:text-accent"
                >
                  <FiDownload aria-hidden /> Open PDF
                </a>
                <p className="w-full text-[12px] text-foreground-muted">Opens on {paper.freeCopy.site}, no account needed.</p>
              </>
            )
          )}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <a
            href={paper.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-w-0 items-center gap-1.5 py-1 text-[12.5px] font-semibold text-accent hover:underline"
          >
            <span className="truncate">{paper.url.replace('https://doi.org/', 'DOI ')}</span>
            <FiExternalLink className="shrink-0" aria-hidden />
          </a>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="inline-flex shrink-0 items-center gap-1 py-1 text-[12.5px] font-semibold text-foreground-muted hover:text-foreground"
          >
            Quick facts <FiChevronDown className={cn('transition-transform', open && 'rotate-180')} aria-hidden />
          </button>
        </div>
      </div>
      {open && (
        <dl className="grid grid-cols-[64px_1fr] gap-x-3 gap-y-1.5 border-t border-border bg-surface-muted/50 px-4 py-3 text-[13px] leading-snug">
          {(
            [
              ['Aim', paper.objective],
              ['Method', paper.method],
              ['Data', paper.data],
              ['Found', paper.findings],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-bold text-foreground-muted">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <dt className="font-bold text-highlight">Tip</dt>
          <dd>Limitations are not listed here. Look in the Discussion or Conclusion.</dd>
        </dl>
      )}
      {viewer && <PaperViewer paper={paper} color={color} onClose={() => setViewer(false)} />}
    </article>
  );
}
