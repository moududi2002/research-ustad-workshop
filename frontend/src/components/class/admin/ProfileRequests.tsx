// frontend/src/components/class/admin/ProfileRequests.tsx
//
// Profile requests (Admins with "students.manage", and Super Admin):
//   Email changes  : approve or reject what students asked for
//   Name changes   : let a student change the full name one more time
//                    (only when they asked officially; students are not told
//                    that this is possible)

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiEdit3, FiMail, FiRefreshCw, FiSearch, FiUnlock, FiX } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  allowNameChange,
  decideEmailRequest,
  listEmailRequests,
  searchStudentsForName,
  type AdminEmailRequest,
  type NameLockStudent,
} from '@/lib/class/classProfileApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import ModalFrame, { inputClass } from '../shared/ModalFrame';

const STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: 'Waiting', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  approved: { label: 'Approved · code not entered yet', className: 'bg-sky-50 text-sky-800 ring-sky-200' },
  done: { label: 'Changed', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  rejected: { label: 'Rejected', className: 'bg-red-50 text-red-700 ring-red-200' },
  cancelled: { label: 'Cancelled by student', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

const FILTERS = [
  { key: 'pending', label: 'Waiting' },
  { key: 'open', label: 'Open' },
  { key: '', label: 'All' },
];

function EmailRequests() {
  const [filter, setFilter] = useState('pending');
  const [data, setData] = useState<{ rows: AdminEmailRequest[]; pending: number } | null>(null);
  const [error, setError] = useState('');
  const [deciding, setDeciding] = useState<{ row: AdminEmailRequest; approve: boolean } | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await listEmailRequests(filter));
      setError('');
    } catch (e) {
      setError(apiError(e, 'Could not load the requests.'));
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function decide() {
    if (!deciding) return;
    setBusy(true);
    try {
      await decideEmailRequest(deciding.row.id, deciding.approve, note.trim());
      toast.success(deciding.approve ? 'Approved. The student confirms it with a code.' : 'Rejected. The student sees your reason.');
      setDeciding(null);
      setNote('');
      await load();
    } catch (e) {
      toast.error(apiError(e, 'Could not save.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-sm font-bold">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-4 py-2 ${filter === f.key ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              {f.label}
              {f.key === 'pending' && data ? ` (${data.pending})` : ''}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50">
          <FiRefreshCw />
        </button>
      </div>

      {error ? (
        <ErrorBox message={error} />
      ) : !data ? (
        <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
      ) : !data.rows.length ? (
        <EmptyBox>{filter === 'pending' ? 'No request is waiting.' : 'No requests.'}</EmptyBox>
      ) : (
        <ul className="space-y-3">
          {data.rows.map((r) => {
            const s = STATUS[r.status] ?? STATUS.pending;
            return (
              <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900">
                      {r.fullName} {r.studentId && <span className="ml-1 font-mono text-xs font-semibold text-slate-500">{r.studentId}</span>}
                    </p>
                    <p className="mt-1 break-all text-sm text-slate-600">
                      <span className="text-slate-400 line-through decoration-slate-300">{r.currentEmail}</span>
                      <span className="mx-2 text-slate-400">→</span>
                      <b className="text-[#263D55]">{r.newEmail}</b>
                    </p>
                    <p className="mt-2 rounded-xl bg-[#F5F8FB] px-3 py-2 text-sm text-slate-700">“{r.reason}”</p>
                    <p className="mt-2 text-xs text-slate-400">
                      Asked {formatDhaka(r.createdAt)}
                      {r.decidedByName && ` · decided by ${r.decidedByName} ${r.decidedAt ? formatDhaka(r.decidedAt) : ''}`}
                      {r.note && ` · note: ${r.note}`}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${s.className}`}>{s.label}</span>
                </div>
                {r.status === 'pending' && (
                  <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                    <button type="button" onClick={() => setDeciding({ row: r, approve: false })} className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50">
                      <FiX aria-hidden="true" /> Reject
                    </button>
                    <button type="button" onClick={() => setDeciding({ row: r, approve: true })} className="inline-flex items-center gap-1.5 rounded-xl bg-[#263D55] px-4 py-2 text-sm font-bold text-white hover:bg-[#1d3045]">
                      <FiCheck aria-hidden="true" /> Approve
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {deciding && (
        <ModalFrame
          eyebrow="Email change"
          title={deciding.approve ? 'Approve this change?' : 'Reject this request?'}
          onClose={() => setDeciding(null)}
          busy={busy}
          footer={
            <>
              <button type="button" onClick={() => setDeciding(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700">
                Back
              </button>
              <button
                type="button"
                disabled={busy || (!deciding.approve && note.trim().length < 3)}
                onClick={() => void decide()}
                className={`rounded-xl px-6 py-3 text-sm font-bold text-white disabled:opacity-50 ${deciding.approve ? 'bg-[#263D55]' : 'bg-red-600'}`}
              >
                {deciding.approve ? 'Approve' : 'Reject'}
              </button>
            </>
          }
        >
          <p className="text-sm leading-6 text-slate-600">
            {deciding.approve ? (
              <>
                <b>{deciding.row.fullName}</b> gets a code at <b className="break-all">{deciding.row.newEmail}</b>. The email changes everywhere only after they
                enter that code, so the new address is proven to be theirs.
              </>
            ) : (
              <>The student sees your reason on the profile page.</>
            )}
          </p>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">{deciding.approve ? 'Note for the student (optional)' : 'Reason'}</span>
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={inputClass} />
          </label>
        </ModalFrame>
      )}
    </div>
  );
}

function NameChanges() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<NameLockStudent[] | null>(null);
  const [busy, setBusy] = useState('');

  useEffect(() => {
    if (q.trim().length < 2) {
      setRows(null);
      return;
    }
    const t = window.setTimeout(() => {
      searchStudentsForName(q.trim())
        .then(setRows)
        .catch((e) => toast.error(apiError(e, 'Search failed.')));
    }, 300);
    return () => window.clearTimeout(t);
  }, [q]);

  async function allow(s: NameLockStudent) {
    setBusy(s.id);
    try {
      await allowNameChange(s.id);
      setRows((list) => list?.map((x) => (x.id === s.id ? { ...x, canChangeName: true } : x)) ?? null);
      toast.success(`${s.fullName} can change the name once more.`);
    } catch (e) {
      toast.error(apiError(e, 'Could not allow it.'));
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-600">
        Students can change their full name once; after that it is locked. Use this only when a student asks officially (for example to
        correct the spelling for the certificate). Students are not shown that more changes can be allowed.
      </div>
      <div className="relative">
        <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a student by name, email, phone or Student ID"
          aria-label="Search student"
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm outline-hidden focus:border-[#3A5A78]"
        />
      </div>
      {rows && !rows.length && <EmptyBox>No student found.</EmptyBox>}
      {rows && rows.length > 0 && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {rows.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{s.fullName}</p>
                <p className="truncate text-xs text-slate-500">
                  {s.studentId && <span className="mr-2 font-mono">{s.studentId}</span>}
                  {s.email}
                </p>
              </div>
              {s.canChangeName ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">Can change the name</span>
              ) : (
                <button
                  type="button"
                  disabled={busy === s.id}
                  onClick={() => void allow(s)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#263D55] px-4 py-2 text-sm font-bold text-[#263D55] hover:bg-[#F2F6FA] disabled:opacity-50"
                >
                  <FiUnlock aria-hidden="true" /> Allow one more change
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ProfileRequests() {
  const [tab, setTab] = useState<'email' | 'name'>('email');

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C99589]">Students</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-[#263D55]">Profile requests</h1>
        <p className="mt-1 text-sm text-slate-500">Email changes students asked for, and permission for one more name change.</p>
      </div>

      <div className="flex gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5">
        {[
          { key: 'email' as const, label: 'Email changes', icon: FiMail },
          { key: 'name' as const, label: 'Name changes', icon: FiEdit3 },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold ${tab === key ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-[#F5F8FB]'}`}
          >
            <Icon aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {tab === 'email' ? <EmailRequests /> : <NameChanges />}
    </div>
  );
}
