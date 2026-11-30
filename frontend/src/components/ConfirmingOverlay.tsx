// frontend/src/components/ConfirmingOverlay.tsx

'use client';

import { useEffect } from 'react';

export default function ConfirmingOverlay({ open }: { open: boolean }) {
  // While open: lock page scroll and warn before the tab is closed/refreshed.
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('beforeunload', warn);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-live="polite"
      aria-labelledby="confirming-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#263D55]/80 px-4 backdrop-blur-sm"
    >
      <style>{`
        @keyframes ru-pop { from { opacity: 0; transform: translateY(16px) scale(.96); } to { opacity: 1; transform: none; } }
        @keyframes ru-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(350%); } }
        @keyframes ru-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes ru-dot { 0%, 80%, 100% { opacity: .2; } 40% { opacity: 1; } }
        .ru-pop { animation: ru-pop .35s ease-out both; }
        .ru-slide { animation: ru-slide 1.4s ease-in-out infinite; }
        .ru-float { animation: ru-float 1.8s ease-in-out infinite; }
        .ru-dot { animation: ru-dot 1.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .ru-pop, .ru-slide, .ru-float, .ru-dot { animation: none !important; }
        }
      `}</style>

      <div className="ru-pop w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl sm:p-10">
        {/* Animated seal */}
        <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-emerald-200/70" />
          <span className="absolute inset-2 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600 [animation-duration:1.4s]" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg">
            <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
          </span>
        </div>

        <p className="mt-6 text-xs font-bold uppercase tracking-widest text-[#3A5A78]">
          Research Ustad · Batch-01
        </p>

        <h2 id="confirming-title" className="mt-3 text-2xl font-extrabold text-slate-900">
          Please wait for confirmation
        </h2>

        <p className="mt-4 text-sm leading-7 text-slate-600">
          It takes some moments to complete your registration. After successful
          registration, you will get an SMS and an email at your registered phone
          number and email address.
        </p>

        {/* Email / SMS chips */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <span className="ru-float inline-flex items-center gap-2 rounded-full bg-[#F5F8FB] px-4 py-2 text-xs font-semibold text-[#3A5A78]">
            ✉ Email
          </span>
          <span className="ru-float inline-flex items-center gap-2 rounded-full bg-[#F5F8FB] px-4 py-2 text-xs font-semibold text-[#3A5A78] [animation-delay:.4s]">
            💬 SMS
          </span>
        </div>

        {/* Indeterminate progress bar */}
        <div className="mx-auto mt-7 h-1.5 w-48 overflow-hidden rounded-full bg-slate-100">
          <div className="ru-slide h-full w-1/3 rounded-full bg-emerald-600" />
        </div>

        <p className="mt-5 flex items-center justify-center gap-1 text-sm font-bold text-emerald-700">
          Keep patience
          <span className="ru-dot">.</span>
          <span className="ru-dot [animation-delay:.2s]">.</span>
          <span className="ru-dot [animation-delay:.4s]">.</span>
        </p>

        <p className="mt-2 text-xs text-slate-400">
          Please do not close or refresh this page.
        </p>
      </div>
    </div>
  );
}