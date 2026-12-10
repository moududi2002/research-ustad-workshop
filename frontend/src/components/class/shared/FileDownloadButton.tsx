// frontend/src/components/class/shared/FileDownloadButton.tsx
//
// Downloads a class file with the login cookie (files are never public).

'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiDownload } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { downloadClassFile, formatBytes, type FileInfo } from '@/lib/class/classFilesApi';

export default function FileDownloadButton({
  file,
  showName = false,
  className = '',
}: {
  file: Pick<FileInfo, 'id' | 'name'> & { size?: number };
  showName?: boolean;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  async function download() {
    if (busy) return;

    setBusy(true);

    try {
      await downloadClassFile(file);
    } catch (err) {
      toast.error(apiError(err, 'Unable to download the file.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void download()}
      disabled={busy}
      className={
        className ||
        'inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50'
      }
    >
      <FiDownload aria-hidden="true" />
      {busy ? 'Downloading...' : showName ? `${file.name}${file.size ? ` (${formatBytes(file.size)})` : ''}` : 'Download'}
    </button>
  );
}