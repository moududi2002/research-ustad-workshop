// frontend/src/components/class/certificates/CertificateCard.tsx
//
// A student's certificate as a card, with View and Download buttons.

'use client';

import { QRCodeSVG } from 'qrcode.react';
import { FiAward, FiDownload, FiEye, FiRefreshCw } from 'react-icons/fi';

import { formatCertDate, type MyCertificate } from '@/lib/class/classCertificateApi';

export default function CertificateCard({
  certificate,
  downloading,
  onView,
  onDownload,
}: {
  certificate: MyCertificate;
  downloading: boolean;
  onView: () => void;
  onDownload: () => void;
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-[#E4D3AE] bg-white shadow-soft">
      {/* Same look as the printed certificate: gold frame, navy inner line. */}
      <div className="m-3 rounded-xl border-2 border-[#C59035] p-1">
        <div className="rounded-lg border border-[#333456] bg-gradient-to-br from-[#FFFDF8] to-[#F5F8FB] p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#263D55] text-xl text-[#F0C9BE] ring-2 ring-[#C59035] ring-offset-2">
                <FiAward aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8793AA]">
                  Certificate of Completion
                </p>
                <p className="font-display text-sm font-extrabold text-[#263D55]">Research Ustad</p>
              </div>
            </div>

            <div className="shrink-0 rounded-lg bg-white p-1.5 ring-1 ring-slate-200">
              <QRCodeSVG value={certificate.verifyUrl} size={56} level="M" aria-label="Verification QR code" />
            </div>
          </div>

          <h3 className="mt-5 font-display text-lg font-extrabold leading-snug text-[#263D55]">
            {certificate.title}
          </h3>
          <p className="mt-1 text-sm text-slate-600">Awarded to {certificate.fullName}</p>

          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-xs">
            <div>
              <dt className="font-bold uppercase tracking-wider text-[#8793AA]">Certificate ID</dt>
              <dd className="mt-1 break-all font-mono font-bold text-[#444C60]">{certificate.certificateId}</dd>
            </div>
            <div>
              <dt className="font-bold uppercase tracking-wider text-[#8793AA]">Completed on</dt>
              <dd className="mt-1 font-bold text-[#444C60]">{formatCertDate(certificate.completionDate)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 px-5 pb-5 pt-2">
        <button
          type="button"
          onClick={onView}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55]"
        >
          <FiEye aria-hidden="true" /> View
        </button>
        <button
          type="button"
          onClick={onDownload}
          disabled={downloading}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {downloading ? (
            <FiRefreshCw className="animate-spin" aria-hidden="true" />
          ) : (
            <FiDownload aria-hidden="true" />
          )}
          {downloading ? 'Preparing...' : 'Download PDF'}
        </button>
      </div>
    </article>
  );
}