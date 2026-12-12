// frontend/src/components/class/shared/FilePreviewModal.tsx
//
// Opens a class file inside the page: pictures, PDF, Word (.docx) and plain
// text / code. The file is fetched with the login cookie; nothing is public.
// Word files are drawn by the browser itself (no upload to any other service).
// The look of a Word file can differ a little from Word.

'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiDownload, FiRefreshCw, FiX } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  downloadClassFile,
  fetchClassFileBlob,
  formatBytes,
  previewKindOf,
  type PreviewKind,
} from '@/lib/class/classFilesApi';
import MarkdownView from './MarkdownView';

const TEXT_LIMIT = 300_000;

// A Word file can hold links and styles: after drawing it, remove anything that could run.
function cleanDocument(root: HTMLElement) {
  root.querySelectorAll('script, iframe, object, embed, form, meta, link[rel=import]').forEach((el) => el.remove());

  root.querySelectorAll<HTMLElement>('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
    }

    if (el instanceof HTMLAnchorElement) {
      const href = el.getAttribute('href') ?? '';

      if (!/^(https?:|mailto:|#)/i.test(href)) el.removeAttribute('href');

      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }
  });
}

export default function FilePreviewModal({
  file,
  onClose,
}: {
  file: { id: string; name: string; size?: number };
  onClose: () => void;
}) {
  const kind = previewKindOf(file.name) as PreviewKind;
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  // A .md file is shown as formatted text; the source can be shown too.
  const [source, setSource] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const docRoot = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    let made = '';

    setLoading(true);
    setError('');

    (async () => {
      try {
        const blob = await fetchClassFileBlob(file.id);

        if (!active) return;

        if (kind === 'image' || kind === 'pdf') {
          // The type is set here, so the browser never guesses it.
          const typed = new Blob([blob], { type: kind === 'pdf' ? 'application/pdf' : blob.type });

          made = URL.createObjectURL(typed);
          setUrl(made);
        } else if (kind === 'text' || kind === 'markdown') {
          const content = await blob.slice(0, TEXT_LIMIT).text();

          if (active) setText(blob.size > TEXT_LIMIT ? `${content}\n\n... (only the first part is shown, download to see all)` : content);
        } else if (kind === 'docx') {
          const { renderAsync } = await import('docx-preview');

          if (!active || !docRoot.current) return;

          await renderAsync(await blob.arrayBuffer(), docRoot.current, undefined, {
            inWrapper: true,
            breakPages: true,
            ignoreLastRenderedPageBreak: true,
            experimental: false,
            useBase64URL: true,
          });

          cleanDocument(docRoot.current);
        }
      } catch (err) {
        if (active) {
          setError(
            kind === 'docx'
              ? 'This Word file could not be shown. Please download it.'
              : apiError(err, 'Unable to open the file.'),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [file.id, kind]);

  // Escape closes; the page behind does not scroll.
  useEffect(() => {
    // Escape closes only the preview, not the window it was opened from.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    const previous = document.body.style.overflow;

    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  // Drawn on the page itself, so no window around the button can cut it off.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview: ${file.name}`}
      data-testid="file-preview"
      className="fixed inset-0 z-70 flex flex-col bg-[#263D55]/80 p-3 backdrop-blur-[2px] sm:p-6"
      onClick={onClose}
    >
      <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold text-slate-900">{file.name}</p>
            {file.size ? <p className="text-xs text-slate-500">{formatBytes(file.size)}</p> : null}
          </div>
          <button
            type="button"
            onClick={() => void downloadClassFile(file).catch(() => undefined)}
            aria-label="Download"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <FiDownload aria-hidden="true" /> <span className="hidden sm:inline">Download</span>
          </button>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label="Close the preview"
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="relative min-h-0 flex-1 overflow-auto bg-[#F5F8FB]">
          {loading && (
            <p className="absolute inset-0 grid place-items-center text-sm text-slate-500">
              <span className="flex items-center gap-2"><FiRefreshCw className="animate-spin" aria-hidden="true" /> Opening...</span>
            </p>
          )}

          {error && <p role="alert" className="p-6 text-sm font-semibold text-red-600">{error}</p>}

          {!error && kind === 'image' && url && (
            <div className="grid min-h-full place-items-center p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={file.name} data-testid="preview-image" className="max-h-[80vh] max-w-full rounded-lg object-contain" />
            </div>
          )}

          {!error && kind === 'pdf' && url && (
            <iframe src={url} title={file.name} data-testid="preview-pdf" className="h-full min-h-[70vh] w-full border-0 bg-white" />
          )}

          {!error && kind === 'markdown' && !loading && (
            <div className="min-h-full bg-white">
              <div className="flex justify-end gap-1 border-b border-slate-100 bg-white px-4 py-2">
                <button
                  type="button"
                  aria-pressed={!source}
                  onClick={() => setSource(false)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${!source ? 'bg-[#3A5A78] text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Formatted
                </button>
                <button
                  type="button"
                  aria-pressed={source}
                  onClick={() => setSource(true)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${source ? 'bg-[#3A5A78] text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Source
                </button>
              </div>
              {source ? (
                <pre data-testid="preview-text" className="m-0 whitespace-pre-wrap wrap-break-word p-4 font-mono text-[13px] leading-6 text-slate-800">{text}</pre>
              ) : (
                <MarkdownView text={text} />
              )}
            </div>
          )}

          {!error && kind === 'text' && !loading && (
            <pre data-testid="preview-text" className="m-0 min-h-full whitespace-pre-wrap wrap-break-word bg-white p-4 font-mono text-[13px] leading-6 text-slate-800">{text}</pre>
          )}

          {/* The Word file is drawn into this box. */}
          <div ref={docRoot} data-testid="preview-docx" className={kind === 'docx' && !error ? 'min-h-full' : 'hidden'} />
        </div>

        {kind === 'pdf' && !error && (
          <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500">
            If the PDF does not show on your phone, use Download.
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
}