// frontend/src/components/class/certificates/CertificateViewerModal.tsx
//
// Shows a certificate PDF in a dialog. The server draws the PDF when the
// dialog opens; it is shown from memory and can be downloaded from here.
// Nothing is stored on the server.

'use client';

import { useEffect, useState } from 'react';
import { FiDownload, FiExternalLink, FiRefreshCw } from 'react-icons/fi';

import {
  fetchCertificatePdf,
  pdfErrorText,
  pdfPath,
  saveBlob,
  type PdfSource,
} from '@/lib/class/classCertificateApi';
import ModalFrame from '../shared/ModalFrame';

export default function CertificateViewerModal({
  source,
  title,
  onClose,
}: {
  source: PdfSource;
  title: string;
  onClose: () => void;
}) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const key = pdfPath(source);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';

    setBlob(null);
    setUrl('');
    setError('');

    fetchCertificatePdf(source)
      .then((file) => {
        if (cancelled) return;

        objectUrl = URL.createObjectURL(file);
        setBlob(file);
        setUrl(objectUrl);
      })
      .catch((err) => {
        if (!cancelled) setError(pdfErrorText(err));
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  return (
    <ModalFrame
      eyebrow="Certificate"
      title={title}
      onClose={onClose}
      wide
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <FiExternalLink aria-hidden="true" /> Open in new tab
            </a>
          )}
          <button
            type="button"
            disabled={!blob}
            onClick={() => blob && saveBlob(blob, `${source.certificateId}.pdf`)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50"
          >
            <FiDownload aria-hidden="true" /> Download PDF
          </button>
        </>
      }
    >
      {!url && !error && (
        <div className="flex h-72 flex-col items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-xl text-[#3A5A78]" aria-hidden="true" />
          Preparing your certificate...
        </div>
      )}

      {error && (
        <div className="flex h-72 flex-col items-center justify-center gap-4 text-center">
          <p role="alert" className="max-w-sm rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="rounded-xl bg-[#3A5A78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#263D55]"
          >
            Try again
          </button>
        </div>
      )}

      {url && (
        <>
          <iframe
            src={url}
            title={`Certificate ${source.certificateId}`}
            className="h-[62vh] w-full rounded-xl border border-slate-200 bg-slate-50"
          />
          <p className="text-center text-xs leading-5 text-slate-500">
            Can&apos;t see the certificate here (some phones do not show PDFs inside a page)? Use{' '}
            <strong>Download PDF</strong> or <strong>Open in new tab</strong>.
          </p>
        </>
      )}
    </ModalFrame>
  );
}