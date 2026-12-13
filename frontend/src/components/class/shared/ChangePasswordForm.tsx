// frontend/src/components/class/shared/ChangePasswordForm.tsx
//
// Used by every role. Opened automatically after login when the account
// still has a temporary password.

'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiAlertCircle } from 'react-icons/fi';

import { apiError, changePassword } from '@/lib/class/classApi';
import { useClassUser } from './ClassGuard';
import { currentNext } from '@/lib/class/loginNext';
import { dashboardPath } from './classRoles';

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 outline-hidden transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10';

export default function ChangePasswordForm() {
  const user = useClassUser();
  const router = useRouter();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError('');

    try {
      await changePassword(current, next, confirm);
      toast.success('Password changed');
      router.replace(currentNext() ?? dashboardPath(user.role));
    } catch (err) {
      setError(apiError(err, 'Unable to change the password.'));
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-9">
      <h1 className="font-display text-2xl font-extrabold text-[#263D55]">
        Change your password
      </h1>

      {user.mustChangePassword ? (
        <p className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          <FiAlertCircle aria-hidden="true" className="mt-0.5 shrink-0" />
          You are using a temporary password. Please choose a new one to
          continue.
        </p>
      ) : (
        <p className="mt-2 text-sm leading-6 text-slate-500">
          You will stay signed in on this device. Other devices are signed
          out.
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            {user.mustChangePassword ? 'Temporary password' : 'Current password'}
          </span>
          <input
            required
            type="password"
            autoComplete="current-password"
            maxLength={128}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            New password
          </span>
          <input
            required
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            placeholder="At least 8 characters, with a letter and a number"
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            Confirm new password
          </span>
          <input
            required
            type="password"
            autoComplete="new-password"
            maxLength={128}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={inputClass}
          />
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#3A5A78] px-6 py-4 font-bold text-white transition hover:bg-[#263D55] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Saving...' : 'Change Password'}
        </button>
      </form>
    </div>
  );
}