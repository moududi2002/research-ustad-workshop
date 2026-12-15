// frontend/src/components/class/account/StudentDetails.tsx
//
// A student's own details on "My profile".
//   - Name (while allowed), phone, university, department and academic
//     status: one Save, updated everywhere in the LMS.
//   - Email: a request to the Admins; after approval a code is sent to the
//     new address, and entering it finishes the change.
//   - Student ID and registrations are fixed.

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiClock, FiEdit2, FiLock, FiMail, FiRefreshCw, FiSave, FiX } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  cancelEmailChange,
  confirmEmailChange,
  getMyEmailRequest,
  requestEmailChange,
  saveMyDetails,
  sendEmailChangeCode,
  type DetailField,
  type EmailRequest,
  type MyProfile,
} from '@/lib/class/classProfileApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import ModalFrame, { inputClass } from '../shared/ModalFrame';

type Form = Record<DetailField, string>;

const formOf = (d: MyProfile['details']): Form => ({
  fullName: d.fullName ?? '',
  phone: d.phone ?? '',
  university: d.university ?? '',
  department: d.department ?? '',
  academicStatus: d.academicStatus ?? '',
});

const PHONE_OK = /^(\+?88)?0?1[3-9]\d{8}$/;

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

function Fixed({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
        <FiLock aria-hidden="true" /> {label}
      </dt>
      <dd className="min-w-0 wrap-break-word text-sm font-semibold text-slate-800">{value || <span className="font-normal text-slate-400">-</span>}</dd>
    </div>
  );
}

export default function StudentDetails({ profile, onSaved }: { profile: MyProfile; onSaved: () => Promise<void> | void }) {
  const d = profile.details;
  const editable = profile.editable;
  const canName = Boolean(editable?.canChangeName);

  const [form, setForm] = useState<Form>(() => formOf(d));
  const [saving, setSaving] = useState(false);
  const [confirmName, setConfirmName] = useState(false);

  useEffect(() => setForm(formOf(d)), [d]);

  const initial = useMemo(() => formOf(d), [d]);
  const changed = (Object.keys(form) as DetailField[]).filter((k) => form[k].trim() !== initial[k].trim());

  const problems: Partial<Record<DetailField, string>> = {};
  if (form.fullName.trim().length < 2) problems.fullName = 'Write your full name.';
  if (form.phone.trim() && !PHONE_OK.test(form.phone.replace(/[\s-]/g, ''))) problems.phone = 'Use a Bangladesh mobile number: 01XXXXXXXXX';
  if (changed.includes('university') && form.university.trim().length < 2) problems.university = 'Write your university or institution.';
  const blocked = changed.some((k) => problems[k]);

  async function save() {
    setSaving(true);
    try {
      const body = Object.fromEntries(changed.map((k) => [k, form[k].trim()]));
      const done = await saveMyDetails(body);
      setConfirmName(false);
      if (done.includes('fullName')) {
        toast.success('Saved. Your new name is used everywhere.');
        // The name in the menu comes with the login: load the page again.
        window.setTimeout(() => window.location.reload(), 900);
        return;
      }
      toast.success('Saved. Your details are updated everywhere.');
      await onSaved();
    } catch (error) {
      toast.error(apiError(error, 'Could not save.'));
    } finally {
      setSaving(false);
    }
  }

  function onSave(event: React.FormEvent) {
    event.preventDefault();
    if (!changed.length || blocked) return;
    if (changed.includes('fullName')) setConfirmName(true);
    else void save();
  }

  const set = (k: DetailField) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
      <div className="flex items-center gap-2">
        <FiEdit2 aria-hidden="true" className="text-[#3A5A78]" />
        <h2 className="font-bold text-slate-900">My details</h2>
      </div>
      <p className="mt-1 text-xs text-slate-500">Keep these correct. When you save, they are updated everywhere in Research Ustad.</p>

      <form onSubmit={onSave} className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field
            label="Full name"
            hint={
              canName
                ? 'Write it as it should appear on your certificate. You can change your name only once.'
                : undefined
            }
          >
            {canName ? (
              <input value={form.fullName} onChange={set('fullName')} maxLength={100} autoComplete="name" className={inputClass} />
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F5F8FB] px-4 py-3 text-sm font-semibold text-slate-700">
                <FiLock aria-hidden="true" className="shrink-0 text-slate-400" /> {d.fullName}
              </div>
            )}
          </Field>
          {problems.fullName && changed.includes('fullName') && <p className="mt-1 text-xs font-semibold text-red-600">{problems.fullName}</p>}
        </div>

        <div>
          <Field label="Phone / WhatsApp">
            <input value={form.phone} onChange={set('phone')} inputMode="tel" maxLength={20} autoComplete="tel" placeholder="01XXXXXXXXX" className={inputClass} />
          </Field>
          {problems.phone && <p className="mt-1 text-xs font-semibold text-red-600">{problems.phone}</p>}
        </div>

        <Field label="Academic status">
          <select value={form.academicStatus} onChange={set('academicStatus')} className={inputClass}>
            {!form.academicStatus && <option value="">Choose…</option>}
            {(editable?.academicStatuses ?? []).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>

        <div>
          <Field label="University / institution">
            <input value={form.university} onChange={set('university')} maxLength={150} className={inputClass} />
          </Field>
          {problems.university && <p className="mt-1 text-xs font-semibold text-red-600">{problems.university}</p>}
        </div>

        <Field label="Department">
          <input value={form.department} onChange={set('department')} maxLength={150} className={inputClass} />
        </Field>

        <div className="flex flex-wrap items-center justify-end gap-3 sm:col-span-2">
          {changed.length > 0 && (
            <button type="button" onClick={() => setForm(initial)} className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-100">
              Undo changes
            </button>
          )}
          <button
            type="submit"
            disabled={!changed.length || blocked || saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d3045] disabled:opacity-50"
          >
            {saving ? <FiRefreshCw className="animate-spin" aria-hidden="true" /> : <FiSave aria-hidden="true" />} Save details
          </button>
        </div>
      </form>

      <EmailBlock email={d.email} onChanged={onSaved} />

      <dl className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
        <Fixed label="Student ID" value={d.studentId} />
        <Fixed
          label="Registrations"
          value={
            d.programs.length > 0 && (
              <span className="flex flex-wrap gap-2">
                {d.programs.map((p) => (
                  <span key={`${p.key}-${p.registrationId}`} className="rounded-lg bg-[#F5F8FB] px-2.5 py-1 text-xs font-bold text-[#3A5A78]">
                    {p.key} · {p.registrationId}
                  </span>
                ))}
              </span>
            )
          }
        />
        <Fixed label="Joined" value={formatDhaka(d.joinedAt)} />
      </dl>

      {confirmName && (
        <ModalFrame
          eyebrow="Full name"
          title="Change your name?"
          onClose={() => setConfirmName(false)}
          busy={saving}
          footer={
            <>
              <button type="button" onClick={() => setConfirmName(false)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700">
                Check again
              </button>
              <button type="button" onClick={() => void save()} disabled={saving} className="rounded-xl bg-[#263D55] px-6 py-3 text-sm font-bold text-white disabled:opacity-60">
                {saving ? 'Saving…' : 'Yes, change it'}
              </button>
            </>
          }
        >
          <p className="text-sm leading-6 text-slate-600">
            Your name becomes <b className="text-slate-900">{form.fullName.trim()}</b>. This name is used on your certificate and everywhere in
            Research Ustad. <b>You can change your name only once</b>, so please check the spelling.
          </p>
        </ModalFrame>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- email */

function EmailBlock({ email, onChanged }: { email: string; onChanged: () => Promise<void> | void }) {
  const [request, setRequest] = useState<EmailRequest | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [reason, setReason] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setRequest(await getMyEmailRequest());
    } catch {
      setRequest(null);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function run<T>(work: () => Promise<T>, ok: string, after?: (v: T) => void) {
    setBusy(true);
    try {
      const value = await work();
      if (ok) toast.success(ok);
      after?.(value);
    } catch (error) {
      toast.error(apiError(error, 'Could not do that.'));
    } finally {
      setBusy(false);
    }
  }

  const status = request?.status;
  const openRequest = status === 'pending' || status === 'approved';

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-[#F5F8FB] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#3A5A78]">
          <FiMail aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Email (log in with it)</p>
          <p className="break-all text-sm font-semibold text-slate-900">{email}</p>
        </div>
        {request !== undefined && !openRequest && (
          <button type="button" onClick={() => setOpen(true)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#263D55] hover:border-[#3A5A78]">
            Request a change
          </button>
        )}
      </div>

      {status === 'pending' && request && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-bold">
            <FiClock aria-hidden="true" /> Waiting for approval
          </p>
          <p className="mt-1 break-all">
            New email: <b>{request.newEmail}</b> · asked {formatDhaka(request.createdAt)}
          </p>
          <button type="button" disabled={busy} onClick={() => void run(cancelEmailChange, 'Request cancelled.', () => void load())} className="mt-2 text-xs font-bold text-amber-900 underline">
            Cancel the request
          </button>
        </div>
      )}

      {status === 'approved' && request && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <p className="flex items-center gap-2 font-bold">
            <FiCheck aria-hidden="true" /> Approved — confirm your new email
          </p>
          <p className="mt-1 break-all">
            We send a 6-digit code to <b>{request.newEmail}</b>. Enter it here to finish.
          </p>
          {request.note && <p className="mt-1 text-xs">Note from Research Ustad: {request.note}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(sendEmailChangeCode, '', (r) => { toast.success(`Code sent to ${r.sentTo}`); void load(); })}
              className="rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 disabled:opacity-60"
            >
              {request.codeSentAt ? 'Send the code again' : 'Send the code'}
            </button>
            {request.codeSentAt && (
              <>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6-digit code"
                  aria-label="Code"
                  className="w-36 rounded-xl border border-emerald-300 bg-white px-3 py-2.5 text-center font-mono text-lg tracking-[0.3em] outline-hidden"
                />
                <button
                  type="button"
                  disabled={busy || code.length !== 6}
                  onClick={() =>
                    void run(() => confirmEmailChange(code), 'Your email is changed. Use it to log in from now on.', () => {
                      setCode('');
                      void load();
                      void onChanged();
                    })
                  }
                  className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  Confirm
                </button>
              </>
            )}
            <button type="button" disabled={busy} onClick={() => void run(cancelEmailChange, 'Request cancelled.', () => void load())} className="px-2 text-xs font-bold text-emerald-900 underline">
              Cancel
            </button>
          </div>
        </div>
      )}

      {status === 'rejected' && request && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <p className="flex items-center gap-2 font-bold">
            <FiX aria-hidden="true" /> Your request for {request.newEmail} was not approved
          </p>
          {request.note && <p className="mt-1">Reason: {request.note}</p>}
          <p className="mt-1 text-xs">You can send a new request, or message the Research Ustad team.</p>
        </div>
      )}

      {status === 'done' && request && (
        <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700">
          <FiCheck aria-hidden="true" /> Email changed {formatDhaka(request.completedAt ?? request.createdAt)}.
        </p>
      )}

      {open && (
        <ModalFrame
          eyebrow="Email"
          title="Ask to change your email"
          onClose={() => setOpen(false)}
          busy={busy}
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => requestEmailChange(newEmail.trim(), reason.trim()), 'Request sent. You get a notification when it is decided.', (r) => {
              setRequest(r);
              setOpen(false);
              setNewEmail('');
              setReason('');
            });
          }}
          footer={
            <>
              <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700">
                Cancel
              </button>
              <button type="submit" disabled={busy || !newEmail.trim() || reason.trim().length < 5} className="rounded-xl bg-[#263D55] px-6 py-3 text-sm font-bold text-white disabled:opacity-50">
                Send request
              </button>
            </>
          }
        >
          <p className="text-sm leading-6 text-slate-600">
            Your email is used to log in and for class messages, so an Admin checks the change first. After approval we send a code to the new
            address.
          </p>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">New email</span>
            <input type="email" autoFocus value={newEmail} onChange={(e) => setNewEmail(e.target.value)} maxLength={160} className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Why do you need to change it?</span>
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} className={inputClass} placeholder="e.g. I cannot open my old email any more." />
          </label>
        </ModalFrame>
      )}
    </div>
  );
}
