// frontend/src/components/batch-flow/EnrollmentConfirmedPopup.tsx
//
// Shown once after a payment confirms the enrollment (Batch-02 onwards):
// "Registration confirmed, email and SMS are being sent". The page behind it
// is the normal enrollment screen; closing the popup just reveals it.

'use client';

import { useEffect, useRef } from 'react';
import { FiCheck, FiMail, FiSmartphone, FiX } from 'react-icons/fi';

type NotificationStatus = 'pending' | 'sending' | 'sent' | 'failed';

function Chip({
  icon: Icon,
  label,
  status,
}: {
  icon: typeof FiMail;
  label: string;
  status?: NotificationStatus;
}) {
  const sent = status === 'sent';
  const failed = status === 'failed';

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ring-1 ring-inset ${
        sent
          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
          : failed
            ? 'bg-amber-50 text-amber-800 ring-amber-200'
            : 'bg-[#F5F8FB] text-[#3A5A78] ring-slate-200'
      }`}
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      {label}
      <span className="font-bold">
        {sent ? 'Sent' : failed ? 'Delayed' : 'Sending…'}
      </span>
    </span>
  );
}

export default function EnrollmentConfirmedPopup({
  open,
  onClose,
  registrationId,
  batchLabel,
  email,
  sms,
}: {
  open: boolean;
  onClose: () => void;
  registrationId: string;
  batchLabel: string;
  email?: NotificationStatus;
  sms?: NotificationStatus;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="enrollment-confirmed-title"
      className="fixed inset-0 z-100 flex items-center justify-center bg-[#263D55]/75 px-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl sm:p-10"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <FiX aria-hidden="true" />
        </button>

        <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-emerald-100 motion-safe:animate-ping motion-safe:[animation-iteration-count:2]" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg">
            <FiCheck aria-hidden="true" className="h-8 w-8" />
          </span>
        </div>

        <p className="mt-6 text-xs font-bold uppercase tracking-widest text-[#3A5A78]">
          Research Ustad · {batchLabel}
        </p>

        <h2
          id="enrollment-confirmed-title"
          className="mt-3 text-2xl font-extrabold text-slate-900"
        >
          Registration Confirmed!
        </h2>

        <p className="mt-3 text-sm leading-7 text-slate-600">
          Your payment is verified and your seat is confirmed. We are sending
          your confirmation email and SMS now.
        </p>

        <p className="mt-4 rounded-xl bg-[#F5F8FB] px-4 py-3 text-sm">
          <span className="text-slate-500">Registration ID </span>
          <strong className="break-all text-[#263D55]">{registrationId}</strong>
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Chip icon={FiMail} label="Email" status={email} />
          <Chip icon={FiSmartphone} label="SMS" status={sms} />
        </div>

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="mt-7 w-full rounded-xl bg-[#3A5A78] px-6 py-4 font-bold text-white transition hover:bg-[#263D55]"
        >
          View my enrollment
        </button>
      </div>
    </div>
  );
}
