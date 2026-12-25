// src/components/fc-batch01/live/groups/PaperViewer.tsx
'use client';

// Reads a paper inside the page. Phones cannot show a PDF in a frame, so the
// pages are shown as pictures: the same on every phone and computer. The PDF
// itself is one tap away (Download).

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiDownload, FiExternalLink, FiMinus, FiPlus, FiX } from 'react-icons/fi';
import type { C2Paper } from '@/data/fc-batch01/class-02/slide-types';

const ZOOM = [100, 150, 200, 250];

export default function PaperViewer({ paper, color, onClose }: { paper: C2Paper; color: string; onClose: () => void }) {
  const [zoom, setZoom] = useState(0);
  const [page, setPage] = useState(1);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const pdf = paper.pdf;

  // Inside .ru-classroom, so the colours and the dark theme stay the same.
  useEffect(() => setHost(document.querySelector<HTMLElement>('.ru-classroom') ?? document.body), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const before = document.body.style.overflow;
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = before;
    };
  }, [onClose]);
  useEffect(() => closeButton.current?.focus(), [host]);

  if (!host || !pdf) return null;

  const onScroll = () => {
    const el = scroller.current;
    if (el) setPage(Math.min(pdf.pages, Math.floor((el.scrollTop + el.clientHeight / 2) / (el.scrollHeight / pdf.pages)) + 1));
  };

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={paper.title} className="fixed inset-0 z-50 flex flex-col bg-black/80">
      <header className="flex items-center gap-2 bg-surface px-3 py-2.5 shadow-md sm:px-5">
        <span className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold text-white" style={{ background: color }}>
          {paper.id}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[14px] font-bold">{paper.short}</p>
          <p className="font-mono text-[11.5px] text-foreground-muted">
            Page {page} of {pdf.pages}
          </p>
        </div>
        <IconButton label="Smaller" disabled={zoom === 0} onClick={() => setZoom((z) => z - 1)}>
          <FiMinus />
        </IconButton>
        <IconButton label="Larger" disabled={zoom === ZOOM.length - 1} onClick={() => setZoom((z) => z + 1)}>
          <FiPlus />
        </IconButton>
        <a
          href={`${pdf.base}.pdf`}
          download={pdf.fileName}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-3 text-[13px] font-semibold text-white hover:bg-accent-hover"
        >
          <FiDownload aria-hidden /> <span className="hidden sm:inline">Download PDF</span>
          <span className="sm:hidden">PDF</span>
        </a>
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          aria-label="Close the paper"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border text-foreground-muted hover:text-foreground"
        >
          <FiX className="h-5 w-5" />
        </button>
      </header>
      <div ref={scroller} onScroll={onScroll} className="min-h-0 flex-1 overflow-auto overscroll-contain">
        <div className="mx-auto max-w-none sm:py-4" style={{ width: `min(${ZOOM[zoom]}%, ${(900 * ZOOM[zoom]) / 100}px)` }}>
          {Array.from({ length: pdf.pages }, (_, i) => (
            // Plain img: the files are already small, nothing for next/image to do.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={`${pdf.base}/${i + 1}.webp`}
              alt={`Page ${i + 1} of ${paper.short}`}
              width={pdf.width}
              height={pdf.height}
              loading={i < 2 ? 'eager' : 'lazy'}
              className="mb-2 block w-full bg-white"
            />
          ))}
          <p className="pb-6 pt-2 text-center text-[12px] text-white/80">
            {pdf.licence} ·{' '}
            <a href={paper.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
              {paper.url.replace('https://doi.org/', 'doi:')} <FiExternalLink aria-hidden />
            </a>
          </p>
        </div>
      </div>
    </div>,
    host,
  );
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border text-foreground-muted hover:text-foreground disabled:opacity-35"
    >
      {children}
    </button>
  );
}
