// frontend/src/components/class/student/StudentPayments.tsx
//
// "My payments": the student's own payment and receipt.

'use client';

import { useEffect, useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { getMyPayments, type MyPayment } from '@/lib/class/classPaymentsApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import { ReceiptButton, StatusPill, taka } from '../payments/paymentUi';
import ClassShell from '../shared/ClassShell';
import { STUDENT_NAV } from './studentNav';

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-slate-100 py-3 last:border-0">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="break-all text-right text-sm font-semibold text-slate-900">{children}</dd>
    </div>
  );
}

export default function StudentPayments() {
  const [rows, setRows] = useState<MyPayment[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyPayments()
      .then(setRows)
      .catch((err) => setError(apiError(err, 'Unable to load your payments.')));
  }, []);

  return (
    <ClassShell nav={STUDENT_NAV}>
      <h1 className="mb-5 font-display text-2xl font-extrabold text-[#263D55]">My payments</h1>

      <ErrorBox message={error} />

      {!rows && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {rows && rows.length === 0 && <EmptyBox>No payment record is linked to your account.</EmptyBox>}

      {rows && rows.length > 0 && (
        <ul className="space-y-4">
          {rows.map((p) => (
            <li key={p.id} className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#263D55]">{p.courseName}</h2>
                  <p className="text-sm text-slate-500">{p.batchName}</p>
                </div>
                <StatusPill status={p.status} />
              </div>

              <p className="mt-5 font-display text-3xl font-extrabold text-[#263D55]">{taka(p.amount, p.currency)}</p>
              {p.discountAmount > 0 && (
                <p className="mt-1 text-sm text-slate-500">
                  Course fee <s>{taka(p.originalAmount, p.currency)}</s> · discount {taka(p.discountAmount, p.currency)}
                  {p.couponCode && <span className="ml-1 font-mono font-bold">({p.couponCode})</span>}
                </p>
              )}

              <dl className="mt-4">
                <Line label="Student ID">{p.registrationId}</Line>
                {p.paymentMethod && <Line label="Payment method">{p.paymentMethod}</Line>}
                {p.transactionId && <Line label="Transaction ID">{p.transactionId}</Line>}
                {p.invoiceNumber && <Line label="Invoice">{p.invoiceNumber}</Line>}
                {p.paidAt && <Line label="Paid on">{formatDhaka(p.paidAt)}</Line>}
                {p.confirmedAt && <Line label="Enrollment confirmed">{formatDhaka(p.confirmedAt)}</Line>}
              </dl>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {p.canReceipt ? (
                  <ReceiptButton
                    source={{ kind: 'mine', id: p.id }}
                    fileName={`Research-Ustad-Receipt-${p.registrationId}.pdf`}
                    label="Download receipt"
                  />
                ) : (
                  <p className="text-sm text-slate-500">The receipt is available after your enrollment is confirmed.</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </ClassShell>
  );
}