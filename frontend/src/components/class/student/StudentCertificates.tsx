// frontend/src/components/class/student/StudentCertificates.tsx
//
// "My certificates": cards with View / Download. On the dashboard it shows
// only when the student has at least one certificate.

'use client';

import { useEffect, useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { getMyCertificates, type MyCertificate } from '@/lib/class/classCertificateApi';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import CertificateCard from '../certificates/CertificateCard';
import CertificateViewerModal from '../certificates/CertificateViewerModal';
import { useCertificateDownload } from '../certificates/certificateUi';

export default function StudentCertificates({
  showEmpty = false,
  heading = true,
}: {
  // The page shows a message when there is none; the dashboard stays quiet.
  showEmpty?: boolean;
  heading?: boolean;
}) {
  const [rows, setRows] = useState<MyCertificate[] | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<MyCertificate | null>(null);
  const { busy, download } = useCertificateDownload();

  useEffect(() => {
    getMyCertificates()
      .then(setRows)
      .catch((err) => setError(apiError(err, 'Unable to load your certificates.')));
  }, []);

  if (!showEmpty && (!rows || rows.length === 0) && !error) return null;

  return (
    <section aria-label="My certificates">
      {heading && (
        <h2 className="mb-4 mt-8 font-display text-xl font-extrabold text-[#263D55]">My certificates</h2>
      )}

      <ErrorBox message={error} />

      {!rows && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {rows && rows.length === 0 && showEmpty && (
        <EmptyBox>You have no certificate yet. It appears here as soon as you complete a course.</EmptyBox>
      )}

      {rows && rows.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          {rows.map((certificate) => (
            <CertificateCard
              key={certificate.id}
              certificate={certificate}
              downloading={busy === certificate.certificateId}
              onView={() => setOpen(certificate)}
              onDownload={() => void download({ kind: 'mine', certificateId: certificate.certificateId })}
            />
          ))}
        </div>
      )}

      {open && (
        <CertificateViewerModal
          source={{ kind: 'mine', certificateId: open.certificateId }}
          title={open.title}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}