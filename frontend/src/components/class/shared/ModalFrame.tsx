// frontend/src/components/class/shared/ModalFrame.tsx
//
// Common dialog frame used by the class forms.

'use client';

import { useEffect } from 'react';
import { FiX } from 'react-icons/fi';

export const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-hidden transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10 disabled:bg-slate-50 disabled:text-slate-500';

export function Field({
  label,
  children,
  className = '',
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}

export default function ModalFrame({
  eyebrow,
  title,
  onClose,
  busy = false,
  wide = false,
  children,
  footer,
  onSubmit,
}: {
  eyebrow: string;
  title: string;
  onClose: () => void;
  busy?: boolean;
  wide?: boolean;
  children: React.ReactNode;
  footer: React.ReactNode;
  onSubmit?: (event: React.FormEvent) => void;
}) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
    };

    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, busy]);

  const Body = onSubmit ? 'form' : 'div';

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ${
          wide ? 'max-w-3xl' : 'max-w-xl'
        }`}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#263D55] p-6 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
              {eyebrow}
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="rounded-xl bg-white/15 p-2.5 hover:bg-white/25"
          >
            <FiX size={20} />
          </button>
        </div>

        <Body
          {...(onSubmit ? { onSubmit } : {})}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">{children}</div>
          <div className="flex shrink-0 justify-end gap-3 border-t border-slate-100 bg-slate-50 p-4">
            {footer}
          </div>
        </Body>
      </section>
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {message}
    </p>
  );
}

export function FormButtons({
  onClose,
  saving,
  label,
  closeLabel = 'Cancel',
}: {
  onClose: () => void;
  saving: boolean;
  label: string;
  closeLabel?: string;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onClose}
        disabled={saving}
        className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
      >
        {closeLabel}
      </button>
      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-[#3A5A78] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60"
      >
        {saving ? 'Saving...' : label}
      </button>
    </>
  );
}