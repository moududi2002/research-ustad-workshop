// frontend/src/components/class/admin/TempPasswordModal.tsx
//
// Shows a temporary password once (after creating a user or resetting a password).

'use client';

import toast from 'react-hot-toast';
import { FiAlertTriangle, FiCopy, FiKey } from 'react-icons/fi';

export interface TempCredentials {
  name: string;
  email: string;
  password: string;
  emailSent: boolean;
  kind: 'created' | 'reset';
}

export default function TempPasswordModal({
  credentials,
  onClose,
}: {
  credentials: TempCredentials;
  onClose: () => void;
}) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(credentials.password);
      toast.success('Password copied');
    } catch {
      toast.error('Could not copy. Please select and copy it manually.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="temp-password-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="bg-[#263D55] p-6 text-white">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15">
            <FiKey aria-hidden="true" />
          </span>
          <h2 id="temp-password-title" className="mt-3 font-display text-xl font-extrabold">
            {credentials.kind === 'created' ? 'Account created' : 'Password reset'}
          </h2>
          <p className="mt-1 text-sm text-slate-200">
            {credentials.name} · {credentials.email}
          </p>
        </div>

        <div className="space-y-4 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Temporary password
            </p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 rounded-xl border border-slate-200 bg-[#F5F8FB] px-4 py-3 text-center font-mono text-lg font-bold tracking-wider text-[#263D55]">
                {credentials.password}
              </code>
              <button
                type="button"
                onClick={() => void copy()}
                aria-label="Copy password"
                className="rounded-xl border border-slate-200 p-3.5 text-slate-600 hover:bg-slate-50"
              >
                <FiCopy />
              </button>
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
            <FiAlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" />
            This password is shown only once. The user must change it at the
            first login.
          </p>

          <p
            className={`rounded-xl p-3 text-xs leading-5 ${
              credentials.emailSent
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-red-50 text-red-700'
            }`}
          >
            {credentials.emailSent
              ? 'The same details were emailed to the user.'
              : 'The email could not be sent. Please share the password securely yourself.'}
          </p>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 p-4 text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#3A5A78] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#263D55]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}