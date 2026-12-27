// frontend/src/components/class/shared/FileUploader.tsx
//
// Pick a file, upload it with a progress bar and show it (name, size,
// download, remove). The parent keeps only the file info.

'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { FiPaperclip, FiTrash2, FiUploadCloud } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  PURPOSE_RULES,
  acceptAttr,
  deleteClassFile,
  formatBytes,
  quickCheck,
  uploadClassFile,
  type FileInfo,
  type FilePurpose,
  type UploadContext,
} from '@/lib/class/classFilesApi';
import FileDownloadButton from './FileDownloadButton';

export default function FileUploader({
  purpose,
  context,
  value,
  onChange,
  disabled = false,
  label = 'Choose a file',
  deleteOnRemove = true,
  hideHint = false,
  pdfOnly = false,
}: {
  purpose: FilePurpose;
  context: UploadContext;
  value: FileInfo | null;
  onChange: (file: FileInfo | null) => void;
  disabled?: boolean;
  label?: string;
  // Delete a file uploaded here when it is replaced or removed (not for exam
  // answers: the saved answer decides what is kept).
  deleteOnRemove?: boolean;
  hideHint?: boolean;
  // Only a PDF is accepted here.
  pdfOnly?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const fresh = useRef<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');

  const busy = progress !== null;

  async function drop(id: string | null) {
    if (!id || !deleteOnRemove) return;

    // Only files nobody uses yet can be deleted; anything else is ignored.
    try {
      await deleteClassFile(id);
    } catch {
      /* already used or gone: the server cleans up */
    }
  }

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    event.target.value = '';

    if (!file || busy) return;

    const problem =
      pdfOnly && !/\.pdf$/i.test(file.name)
        ? 'Please choose a PDF file.'
        : quickCheck(file, purpose);

    if (problem) {
      setError(problem);
      return;
    }

    setError('');
    setProgress(0);

    try {
      const uploaded = await uploadClassFile(purpose, file, context, setProgress);
      const previous = fresh.current;

      fresh.current = uploaded.id;
      onChange(uploaded);
      void drop(previous);
    } catch (err) {
      setError(apiError(err, 'Unable to upload the file.'));
    } finally {
      setProgress(null);
    }
  }

  function remove() {
    const previous = fresh.current;

    fresh.current = null;
    onChange(null);
    void drop(previous);
  }

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept={pdfOnly ? '.pdf' : acceptAttr(purpose)}
        onChange={pick}
        disabled={disabled || busy}
        className="sr-only"
        data-testid="file-input"
        aria-label={label}
      />

      {value && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-[#F5F8FB] px-4 py-3">
          <FiPaperclip aria-hidden="true" className="shrink-0 text-[#3A5A78]" />
          <span className="min-w-0 flex-1 basis-40">
            <span className="block truncate text-sm font-semibold text-slate-800">{value.name}</span>
            <span className="block text-xs text-slate-500">{formatBytes(value.size)}</span>
          </span>
          <FileDownloadButton file={value} />
          {!disabled && (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <FiTrash2 aria-hidden="true" /> Remove
            </button>
          )}
        </div>
      )}

      {!disabled && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#3A5A78]/50 bg-white px-4 py-3 text-sm font-bold text-[#3A5A78] hover:bg-[#F5F8FB] disabled:opacity-60"
        >
          <FiUploadCloud aria-hidden="true" />
          {busy ? `Uploading... ${progress}%` : value ? 'Replace file' : label}
        </button>
      )}

      {busy && (
        <div
          role="progressbar"
          aria-valuenow={progress ?? 0}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 overflow-hidden rounded-full bg-slate-200"
        >
          <div className="h-full bg-[#3A5A78] transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      {!hideHint && !disabled && !error && (
        <p className="text-xs text-slate-500">{pdfOnly ? `PDF only. Up to ${formatBytes(PURPOSE_RULES[purpose].maxBytes)}.` : PURPOSE_RULES[purpose].hint}</p>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      )}
    </div>
  );
}