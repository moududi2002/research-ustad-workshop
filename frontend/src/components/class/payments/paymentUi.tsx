// frontend/src/components/class/payments/paymentUi.tsx
//
// Shared pieces of the payment screens: money text, status pill, receipt button.

'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiDownload } from 'react-icons/fi';

import { saveBlob } from '@/lib/class/classCertificateApi';
import {
  fetchReceipt,
  receiptErrorText,
  STATUS_LABEL,
  type PaymentStatus,
  type ReceiptSource,
} from '@/lib/class/classPaymentsApi';

export const taka = (value: number, currency = 'BDT') =>
  `${currency === 'BDT' ? '৳' : `${currency} `}${Math.round(value).toLocaleString('en-US')}`;

const TONE: Record<PaymentStatus, string> = {
  confirmed: 'bg-emerald-50 text-emerald-700',
  paid: 'bg-amber-50 text-amber-700',
  pending: 'bg-sky-50 text-sky-700',
  initiating: 'bg-sky-50 text-sky-700',
  draft: 'bg-slate-100 text-slate-600',
};

export function StatusPill({ status }: { status: PaymentStatus }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${TONE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

// The receipt is made fresh each time and saved from memory.
export function ReceiptButton({
  source,
  fileName,
  label = 'Receipt',
  compact = false,
}: {
  source: ReceiptSource;
  fileName: string;
  label?: string;
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);

    try {
      saveBlob(await fetchReceipt(source), fileName);
    } catch (err) {
      toast.error(receiptErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void download()}
      disabled={busy}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-[#3A5A78] font-bold text-[#3A5A78] hover:bg-[#F5F8FB] disabled:opacity-60 ${
        compact ? 'px-3 py-1.5 text-xs' : 'px-5 py-2.5 text-sm'
      }`}
    >
      <FiDownload aria-hidden="true" /> {busy ? 'Preparing...' : label}
    </button>
  );
}