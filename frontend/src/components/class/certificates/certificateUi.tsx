// frontend/src/components/class/certificates/certificateUi.tsx
//
// Small pieces shared by the student card and the admin screen.

'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';

import {
  fetchCertificatePdf,
  pdfErrorText,
  saveBlob,
  type DeliveryStatus,
  type PdfSource,
} from '@/lib/class/classCertificateApi';
import { Pill } from '../assess/AssessUi';

// Draws the PDF on the server and saves it to the device. Nothing is kept
// on the server; the file only exists in the browser's memory until saved.
export function useCertificateDownload() {
  const [busy, setBusy] = useState('');

  async function download(source: PdfSource) {
    if (busy) return;

    setBusy(source.certificateId);

    try {
      saveBlob(await fetchCertificatePdf(source), `${source.certificateId}.pdf`);
    } catch (error) {
      toast.error(pdfErrorText(error));
    } finally {
      setBusy('');
    }
  }

  return { busy, download };
}

const DELIVERY: Record<DeliveryStatus, { tone: string; label: string }> = {
  queued: { tone: 'upcoming', label: 'Queued' },
  sending: { tone: 'in_progress', label: 'Sending' },
  sent: { tone: 'published', label: 'Sent' },
  failed: { tone: 'failed', label: 'Failed' },
  skipped: { tone: 'draft', label: 'No number' },
};

export function DeliveryPill({ status }: { status: DeliveryStatus }) {
  const item = DELIVERY[status];

  return <Pill tone={item.tone}>{item.label}</Pill>;
}