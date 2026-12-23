// frontend/src/components/class/batch-management/ParticipantsPanel.tsx
//
// Participants of one batch: overview, search, status filter, details and
// the actions of the old /admin/batch-01/participants page (confirm, payment
// reminder, resend email / SMS, receipt, delete). Refreshes every 30 seconds.

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiCheckCircle,
  FiDownload,
  FiMail,
  FiPhone,
  FiRefreshCw,
  FiSearch,
  FiSend,
  FiTrash2,
  FiX,
} from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { saveBlob } from '@/lib/class/classCertificateApi';
import { downloadCsv } from '@/lib/class/csv';
import { formatDhaka } from '@/lib/class/dhakaTime';
import {
  deleteParticipant,
  fetchParticipantReceipt,
  listParticipants,
  participantAction,
  type ManagedBatch,
  type Participant,
  type ParticipantPage,
  type RegistrationStatus,
} from '@/lib/class/batchManagementApi';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';

const PAGE_SIZE = 20;
const REFRESH_MS = 30_000;

const taka = (value: number) => `৳${Number(value || 0).toLocaleString('en-US')}`;

const STATUS_LABEL: Record<RegistrationStatus, string> = {
  confirmed: 'Confirmed',
  paid: 'Paid · needs confirmation',
  pending: 'Awaiting payment',
  initiating: 'Awaiting payment',
  draft: 'Not paid',
};

const STATUS_TONE: Record<RegistrationStatus, string> = {
  confirmed: 'bg-emerald-50 text-emerald-700',
  paid: 'bg-amber-50 text-amber-700',
  pending: 'bg-sky-50 text-sky-700',
  initiating: 'bg-sky-50 text-sky-700',
  draft: 'bg-slate-100 text-slate-600',
};

const FILTERS: { key: string; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'paid', label: 'Needs confirmation' },
  { key: 'pending', label: 'Awaiting payment' },
  { key: 'draft', label: 'Not paid' },
];

type Action = 'confirm' | 'reminder' | 'resend-payment-email' | 'resend-enrollment-email' | 'resend-sms';

const ACTION_DONE: Record<Action, string> = {
  confirm: 'Enrollment confirmed. Email and SMS are being sent.',
  reminder: 'Payment reminder sent',
  'resend-payment-email': 'Payment email sent',
  'resend-enrollment-email': 'Enrollment email sent',
  'resend-sms': 'SMS sent',
};

function StatusPill({ status }: { status: RegistrationStatus }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${STATUS_TONE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

function Detail({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="border-b border-dashed border-slate-200 py-2.5">
      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-semibold text-slate-800">{value || '—'}</dd>
    </div>
  );
}

function ParticipantDialog({
  batch,
  participant: p,
  onClose,
  onChanged,
}: {
  batch: ManagedBatch;
  participant: Participant;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [typed, setTyped] = useState('');

  const unpaid = p.status === 'draft' || p.status === 'initiating' || p.status === 'pending';
  const hasPayment = p.status === 'paid' || p.status === 'confirmed';
  const canDelete = !hasPayment || typed.trim().toUpperCase() === 'DELETE';

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  async function run(action: Action) {
    setBusy(action);

    try {
      const result = await participantAction(batch.key, p.id, action);
      toast.success(result?.message || ACTION_DONE[action]);
      onChanged();
    } catch (err) {
      toast.error(apiError(err, 'The action could not be completed.'));
    } finally {
      setBusy(null);
    }
  }

  async function receipt() {
    setBusy('receipt');

    try {
      saveBlob(await fetchParticipantReceipt(batch.key, p.id), `Research-Ustad-Receipt-${p.registrationId}.pdf`);
    } catch (err) {
      toast.error(apiError(err, 'Unable to prepare the receipt.'));
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    setBusy('delete');

    try {
      const result = await deleteParticipant(batch.key, p.id);

      if (result.enrollmentRemoved === false) {
        toast.error('Registration deleted, but the student is still in the batch. Remove them from Enrollments.');
      } else {
        toast.success('Registration and enrollment deleted');
      }

      onChanged();
      onClose();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the registration.'));
    } finally {
      setBusy(null);
    }
  }

  const button =
    'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="participant-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-6">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B07468]">
              {batch.name} · {p.registrationId}
            </p>
            <h2 id="participant-title" className="mt-1 text-xl font-extrabold text-[#263D55]">
              {p.fullName}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusPill status={p.status} />
              {p.environment === 'sandbox' && (
                <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-bold text-purple-700">Test payment</span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <dl className="grid gap-x-8 sm:grid-cols-2">
            <Detail label="Email" value={p.email} />
            <Detail label="WhatsApp" value={p.whatsapp} />
            <Detail label="Academic status" value={p.academicStatus} />
            <Detail label={p.targetIntake ? 'Institution' : 'University'} value={p.universityName} />
            <Detail label={p.targetIntake ? 'Study group' : 'Department'} value={p.department} />
            {p.targetIntake ? (
              <>
                <Detail label="Target intake" value={p.targetIntake} />
                <Detail label="Intended major" value={p.intendedMajor} />
                <Detail label="IELTS / TOEFL" value={p.englishTestStatus} />
                <Detail label="SAT / ACT" value={p.satStatus} />
                <Detail label="Question for the Q&A" value={p.question} />
              </>
            ) : (
              <>
                <Detail label="Research level" value={p.researchLevel} />
                <Detail
                  label="Higher study"
                  value={p.higherStudyInterest === 'Yes' ? `Yes · ${p.preferredCountry || 'any country'}` : p.higherStudyInterest}
                />
              </>
            )}
            <Detail label="Heard about us" value={p.registrationSource} />
            <Detail label="Amount" value={`${taka(p.amount)}${p.originalAmount > p.amount ? ` (of ${taka(p.originalAmount)})` : ''}`} />
            <Detail label="Coupon" value={p.couponCode} />
            <Detail label="Transaction ID" value={p.transactionId} />
            <Detail label="Payment method" value={p.paymentMethod} />
            <Detail label="Invoice" value={p.invoiceNumber} />
            <Detail label="Registered" value={formatDhaka(p.createdAt)} />
            <Detail label="Paid" value={p.paidAt ? formatDhaka(p.paidAt) : null} />
            <Detail label="Confirmed" value={p.confirmedAt ? formatDhaka(p.confirmedAt) : null} />
            <Detail label="Email notification" value={p.notifications?.email} />
            <Detail label="SMS notification" value={p.notifications?.sms} />
          </dl>

          {confirmDelete && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <p className="font-bold">Delete this registration?</p>
              <p className="mt-1">
                The registration is cancelled and the student leaves this batch in the LMS. Their other
                courses and batches stay. A copy is kept for audit.
                {hasPayment && ' This person has paid: type DELETE to continue.'}
              </p>
              {hasPayment && (
                <input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder="DELETE"
                  className="mt-3 w-full rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm"
                />
              )}
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete(false);
                    setTyped('');
                  }}
                  className={`${button} border border-slate-300 bg-white text-slate-700`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void remove()}
                  disabled={busy !== null || !canDelete}
                  className={`${button} bg-red-600 text-white hover:bg-red-700`}
                >
                  <FiTrash2 aria-hidden="true" /> {busy === 'delete' ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-[#F5F8FB] p-4">
          {p.status === 'paid' && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void run('confirm')}
              className={`${button} bg-[#3A5A78] text-white hover:bg-[#263D55]`}
            >
              <FiCheckCircle aria-hidden="true" /> {busy === 'confirm' ? 'Confirming...' : 'Confirm enrollment'}
            </button>
          )}
          {unpaid && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void run('reminder')}
              className={`${button} bg-[#3A5A78] text-white hover:bg-[#263D55]`}
            >
              <FiSend aria-hidden="true" /> {busy === 'reminder' ? 'Sending...' : 'Send payment reminder'}
            </button>
          )}
          {p.status === 'confirmed' && (
            <>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void receipt()}
                className={`${button} bg-emerald-700 text-white hover:bg-emerald-800`}
              >
                <FiDownload aria-hidden="true" /> {busy === 'receipt' ? 'Preparing...' : 'Receipt'}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void run('resend-enrollment-email')}
                className={`${button} border border-[#3A5A78] bg-white text-[#3A5A78]`}
              >
                <FiMail aria-hidden="true" /> {busy === 'resend-enrollment-email' ? 'Sending...' : 'Resend enrollment email'}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void run('resend-sms')}
                className={`${button} border border-[#3A5A78] bg-white text-[#3A5A78]`}
              >
                <FiPhone aria-hidden="true" /> {busy === 'resend-sms' ? 'Sending...' : 'Resend SMS'}
              </button>
            </>
          )}
          {hasPayment && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void run('resend-payment-email')}
              className={`${button} border border-[#3A5A78] bg-white text-[#3A5A78]`}
            >
              <FiMail aria-hidden="true" /> {busy === 'resend-payment-email' ? 'Sending...' : 'Resend payment email'}
            </button>
          )}
          {!confirmDelete && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => setConfirmDelete(true)}
              className={`${button} ml-auto text-red-600 hover:bg-red-50`}
            >
              <FiTrash2 aria-hidden="true" /> Delete...
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ParticipantsPanel({ batch }: { batch: ManagedBatch }) {
  const [data, setData] = useState<ParticipantPage | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setLoading(true);

      try {
        setData(await listParticipants(batch.key, { page, limit: PAGE_SIZE, status, search: search || undefined }));
        setError('');
      } catch (err) {
        if (!quiet) setError(apiError(err, 'Unable to load participants.'));
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [batch.key, page, status, search],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Quiet refresh so payments that arrive show up without a click.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !openId) void load(true);
    }, REFRESH_MS);

    return () => window.clearInterval(timer);
  }, [load, openId]);

  // Search after the admin stops typing.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 400);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  async function exportCsv() {
    setExporting(true);

    try {
      const rows: Participant[] = [];
      let next = 1;

      // At most 50 pages of 100 (5,000 rows).
      while (next <= 50) {
        const chunk = await listParticipants(batch.key, { page: next, limit: 100, status, search: search || undefined });
        rows.push(...chunk.rows);
        if (rows.length >= chunk.total || chunk.rows.length === 0) break;
        next += 1;
      }

      // Workshop-02 (USA) asks its own questions.
      const usa = rows.some((r) => r.targetIntake);

      downloadCsv(`${batch.name}-participants.csv`, [
        ['Registration ID', 'Name', 'Email', 'WhatsApp', 'University', 'Department', 'Academic status', 'Status', 'Amount', 'Coupon', 'Transaction ID', 'Payment method', 'Registered', 'Paid', 'Confirmed', 'Environment', ...(usa ? ['Target intake', 'Intended major', 'IELTS / TOEFL', 'SAT / ACT', 'Question'] : [])],
        ...rows.map((r) => [
          r.registrationId,
          r.fullName,
          r.email,
          r.whatsapp,
          r.universityName ?? '',
          r.department ?? '',
          r.academicStatus ?? '',
          r.status,
          r.amount,
          r.couponCode ?? '',
          r.transactionId ?? '',
          r.paymentMethod ?? '',
          formatDhaka(r.createdAt),
          r.paidAt ? formatDhaka(r.paidAt) : '',
          r.confirmedAt ? formatDhaka(r.confirmedAt) : '',
          r.environment ?? '',
          ...(usa
            ? [r.targetIntake ?? '', r.intendedMajor ?? '', r.englishTestStatus ?? '', r.satStatus ?? '', r.question ?? '']
            : []),
        ]),
      ]);
    } catch (err) {
      toast.error(apiError(err, 'Unable to export participants.'));
    } finally {
      setExporting(false);
    }
  }

  const open = data?.rows.find((r) => r.id === openId) ?? null;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const stats = data
    ? [
        { label: 'Registrations', value: data.overview.total },
        { label: 'Awaiting payment', value: data.overview.awaitingPayment },
        { label: 'Paid', value: data.overview.paid },
        { label: 'Confirmed', value: data.overview.confirmed },
        { label: 'Revenue', value: taka(data.overview.revenue) },
      ]
    : [];

  return (
    <div className="space-y-5">
      {data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{s.label}</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#263D55]">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <FiSearch aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <span className="sr-only">Search participants</span>
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Name, email, phone, registration or transaction ID"
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-11 pr-4 text-sm outline-hidden focus:border-[#3A5A78]"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => {
                setStatus(f.key);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                status === f.key ? 'bg-[#263D55] text-white' : 'bg-[#F5F8FB] text-[#3A5A78] hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            aria-label="Refresh"
            className="rounded-xl border border-slate-200 p-2.5 text-[#3A5A78] hover:bg-[#F5F8FB] disabled:opacity-60"
          >
            <FiRefreshCw aria-hidden="true" className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={() => void exportCsv()}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#3A5A78] px-4 py-2.5 text-sm font-bold text-[#3A5A78] hover:bg-[#F5F8FB] disabled:opacity-60"
          >
            <FiDownload aria-hidden="true" /> {exporting ? 'Exporting...' : 'CSV'}
          </button>
        </div>
      </div>

      <ErrorBox message={error} />

      {data && data.rows.length === 0 ? (
        <EmptyBox>No participants match this view yet.</EmptyBox>
      ) : data ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Participant</th>
                <th className="px-4 py-3">Registration ID</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.id} className="border-t border-slate-100 hover:bg-[#FAFBFD]">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{r.fullName}</p>
                    <p className="text-xs text-slate-500">{r.email} · {r.whatsapp}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#263D55]">{r.registrationId}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={r.status} />
                    {r.environment === 'sandbox' && <span className="ml-2 text-xs font-bold text-purple-600">TEST</span>}
                  </td>
                  <td className="px-4 py-3">{taka(r.amount)}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{formatDhaka(r.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setOpenId(r.id)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#3A5A78] hover:bg-[#F5F8FB]"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        !error && (
          <p className="flex items-center gap-2 text-sm font-semibold text-[#3A5A78]">
            <FiRefreshCw aria-hidden="true" className="animate-spin" /> Loading participants...
          </p>
        )
      )}

      {data && data.total > data.pageSize && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-slate-500">
            Page {data.page} of {totalPages} · {data.total} participants
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {open && (
        <ParticipantDialog
          batch={batch}
          participant={open}
          onClose={() => setOpenId(null)}
          onChanged={() => void load(true)}
        />
      )}
    </div>
  );
}
