// frontend/src/app/admin/batch-01/participants/page.tsx

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AdminGuard from '@/components/AdminGuard';
import {
  FiArrowLeft, FiRefreshCw, FiSearch, FiUsers, FiCheckCircle,
  FiClock, FiCreditCard, FiMonitor, FiX, FiMail, FiPhone,
  FiDownload, FiFilter, FiChevronDown, FiSend, FiTrash2, FiAlertTriangle,
} from 'react-icons/fi';

import { io } from 'socket.io-client';
import adminApi from '@/lib/adminApi';

import toast from 'react-hot-toast';

const PAGE_SIZE = 20;

type ParticipantAction = 'confirm' | 'payment-email' | 'enrollment-email' | 'sms';
type RegistrationStatus = 'draft' | 'initiating' | 'pending' | 'paid' | 'confirmed';
type DeviceInfo = {
  type: string;
  browser: string;
  os: string;
  network: string;
  userAgent: string;
};

type Participant = {
  id: string;
  registrationId: string;
  fullName: string;
  email: string;
  whatsapp: string;
  academicStatus: string;
  universityName: string;
  department: string;
  researchLevel: string;
  higherStudyInterest: string;
  preferredCountry: string;
  registrationSource: string;
  status: RegistrationStatus;
  amount: number;
  originalAmount: number;
  couponCode: string | null;
  discountAmount: number;
  environment: string;
  invoiceNumber: string | null;
  transactionId: string | null;
  paymentMethod: string | null;
  paidAt: string | null;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
  notifications: { email: string; sms: string };
  deviceInfo: DeviceInfo | null;
  reminder: { count?: number; lastSentAt?: string } | null;
};

type Overview = {
  total: number;
  awaitingPayment: number;
  paid: number;
  confirmed: number;
  revenue: number;
};

type ApiResponse = {
  rows: Participant[];
  total: number;
  page: number;
  pageSize: number;
  overview: Overview;
};

const emptyOverview: Overview = {
  total: 0, awaitingPayment: 0, paid: 0, confirmed: 0, revenue: 0,
};

const statusColors: Record<RegistrationStatus, string> = {
  draft: 'bg-gray-100 text-gray-700 border-gray-200',
  initiating: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  paid: 'bg-blue-100 text-blue-800 border-blue-200',
  confirmed: 'bg-green-100 text-green-800 border-green-200',
};

function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dhaka',
  }).format(date);
}

function money(value: number) {
  return `৳${Number(value || 0).toLocaleString('en-BD')}`;
}

function StatusPill({ status }: { status: RegistrationStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusColors[status] || statusColors.draft}`}>
      <span className="mr-2 h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function Metric({ label, value, caption, icon, tone }: {
  label: string; value: string; caption: string;
  icon: React.ReactNode; tone: 'indigo' | 'emerald' | 'amber' | 'sky';
}) {
  const tones = {
    indigo: 'bg-[#F5F8FB] text-[#3A5A78]',
    emerald: 'bg-green-100 text-green-800',
    amber: 'bg-amber-100 text-amber-800',
    sky: 'bg-blue-100 text-blue-800',
  };
  return (
    <div className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
        <span className={`rounded-xl p-2.5 ${tones[tone]}`}>{icon}</span>
      </div>
      <div className="mt-2 text-2xl font-extrabold tabular-nums text-[#333456]">{value}</div>
      <p className="mt-1 truncate text-xs text-gray-500">{caption}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="min-w-0 border-b border-gray-100 py-3 last:border-0">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      <p className="break-words text-sm font-semibold text-[#333456]">{value === null || value === undefined || value === '' ? '—' : value}</p>
    </div>
  );
}

function ActionButton({
  tone, busy, disabled, onClick, idle, working,
}: {
  tone: 'indigo' | 'outline';
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
  idle: React.ReactNode;
  working: string;
}) {
  const style = tone === 'indigo'
    ? 'bg-[#3A5A78] text-white hover:bg-[#333456]'
    : 'border border-gray-200 bg-white text-[#3A5A78] hover:bg-[#F5F8FB]';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${style}`}
    >
      {busy ? <><FiRefreshCw className="animate-spin" /> {working}</> : idle}
    </button>
  );
}

function ParticipantDetails({
  participant,
  onClose,
  onDownloadReceipt,
  downloadingReceipt,
  onAction,
  actionBusy,
}: {
  participant: Participant;
  onClose: () => void;
  onDownloadReceipt: () => void;
  downloadingReceipt: boolean;
  onAction: (action: ParticipantAction) => void;
  actionBusy: ParticipantAction | null;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const p = participant;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#333456]/75 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="participant-dialog-title"
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-[#F5F8FB] to-[#F5F8FB] p-6 text-[#333456]">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#C99589]">Batch 01 Participant</p>
            <h2 id="participant-dialog-title" className="mt-2 text-2xl font-extrabold">{p.fullName}</h2>
            <p className="mt-1 break-all text-sm text-gray-500">{p.registrationId}</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close details"
            className="rounded-xl bg-white text-[#3A5A78] p-2.5 hover:bg-gray-100"><FiX size={20} /></button>
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F5F8FB] p-4">
            <StatusPill status={p.status} />
            <span className="text-lg font-extrabold text-[#333456]">{money(p.amount)}</span>
          </div>
          <div className="grid gap-x-7 sm:grid-cols-2">
            <Detail label="Email" value={p.email} />
            <Detail label="WhatsApp" value={p.whatsapp} />
            <Detail label="Academic status" value={p.academicStatus} />
            <Detail label="University" value={p.universityName} />
            <Detail label="Department" value={p.department} />
            <Detail label="Research knowledge" value={p.researchLevel} />
            <Detail label="Higher study interest" value={p.higherStudyInterest} />
            <Detail label="Preferred country" value={p.preferredCountry} />
            <Detail label="Registration source" value={p.registrationSource} />
            <Detail label="Registration created" value={formatDate(p.createdAt)} />
            <Detail label="Coupon code" value={p.couponCode} />
            <Detail label="Coupon discount" value={money(p.discountAmount)} />
            <Detail label="Invoice" value={p.invoiceNumber} />
            <Detail label="Transaction ID" value={p.transactionId} />
            <Detail label="Payment method" value={p.paymentMethod} />
            <Detail label="Payment environment" value={p.environment} />
            <Detail label="Paid at" value={formatDate(p.paidAt)} />
            <Detail label="Confirmed at" value={formatDate(p.confirmedAt)} />
            <Detail label="Email notification" value={p.notifications?.email} />
            <Detail label="SMS notification" value={p.notifications?.sms} />
          </div>
          <div className="rounded-2xl border border-gray-100 bg-[#F5F8FB]/60 p-5">
            <div className="mb-3 flex items-center gap-2 font-extrabold text-[#333456]"><FiMonitor /> Device at registration</div>
            {p.deviceInfo ? (
              <div className="grid gap-x-6 sm:grid-cols-2">
                <Detail label="Device type" value={p.deviceInfo.type} />
                <Detail label="Operating system" value={p.deviceInfo.os} />
                <Detail label="Browser" value={p.deviceInfo.browser} />
                <Detail label="Masked network" value={p.deviceInfo.network} />
                <div className="sm:col-span-2"><Detail label="Browser user agent (reported)" value={p.deviceInfo.userAgent} /></div>
              </div>
            ) : <p className="text-sm text-gray-600">Device information was not captured for this earlier registration.</p>}
          </div>
        </div>
        <div className="shrink-0 border-t border-gray-100 bg-[#F5F8FB] p-4">
          <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              {p.status === 'paid' && (
                <ActionButton
                  tone="indigo"
                  busy={actionBusy === 'confirm'}
                  disabled={actionBusy !== null}
                  onClick={() => onAction('confirm')}
                  idle={<><FiCheckCircle /> Confirm Enrollment</>}
                  working="Confirming..."
                />
              )}

              {p.status === 'confirmed' && (
                <button
                  type="button"
                  onClick={onDownloadReceipt}
                  disabled={downloadingReceipt}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {downloadingReceipt ? (
                    <>
                      <FiRefreshCw className="animate-spin" />
                      Generating Receipt...
                    </>
                  ) : (
                    <>
                      <FiDownload />
                      Download Payment Receipt
                    </>
                  )}
                </button>
              )}

              {(p.status === 'paid' || p.status === 'confirmed') && (
                <ActionButton
                  tone="outline"
                  busy={actionBusy === 'payment-email'}
                  disabled={actionBusy !== null}
                  onClick={() => onAction('payment-email')}
                  idle={<><FiMail /> Resend Payment Email</>}
                  working="Sending..."
                />
              )}

              {p.status === 'confirmed' && (
                <>
                  <ActionButton
                    tone="outline"
                    busy={actionBusy === 'enrollment-email'}
                    disabled={actionBusy !== null}
                    onClick={() => onAction('enrollment-email')}
                    idle={<><FiMail /> Resend Enrollment Email</>}
                    working="Sending..."
                  />
                  <ActionButton
                    tone="outline"
                    busy={actionBusy === 'sms'}
                    disabled={actionBusy !== null}
                    onClick={() => onAction('sms')}
                    idle={<><FiPhone /> Resend SMS</>}
                    working="Sending..."
                  />
                </>
              )}

              {p.status !== 'confirmed' && (
                <p className="text-xs font-medium text-gray-500">
                  Receipt will be available after payment confirmation.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#3A5A78] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#333456]"
            >
              Close
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function ActionSheet({
  participant,
  busy,
  onClose,
  onReminder,
  onDelete,
}: {
  participant: Participant;
  busy: 'reminder' | 'delete' | null;
  onClose: () => void;
  onReminder: () => void;
  onDelete: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [typed, setTyped] = useState('');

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

  const p = participant;
  const unpaid = p.status === 'draft' || p.status === 'initiating' || p.status === 'pending';
  const hasPayment = p.status === 'paid' || p.status === 'confirmed';
  const canDelete = !hasPayment || typed.trim().toUpperCase() === 'DELETE';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="action-dialog-title"
        className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="bg-gradient-to-r from-indigo-950 to-indigo-700 p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-200">Actions</p>
          <h2 id="action-dialog-title" className="mt-1 text-lg font-extrabold">{p.fullName}</h2>
          <p className="mt-1 break-all text-xs text-indigo-100">{p.registrationId}</p>
          <div className="mt-3"><StatusPill status={p.status} /></div>
        </div>

        <div className="space-y-3 p-5">
          {unpaid && (
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              <div className="flex items-start gap-3">
                <span className="rounded-lg bg-indigo-100 p-2 text-indigo-700"><FiSend /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-indigo-950">Send payment reminder</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Sends an SMS to {p.whatsapp} and an email to {p.email} asking them to complete the payment.
                  </p>
                  {p.reminder?.lastSentAt && (
                    <p className="mt-2 text-xs font-semibold text-slate-500">
                      Last sent {formatDate(p.reminder.lastSentAt)} · {p.reminder.count || 1} sent so far
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onReminder}
                disabled={busy !== null || confirmDelete}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === 'reminder'
                  ? <><FiRefreshCw className="animate-spin" /> Sending...</>
                  : <><FiSend /> Send Reminder</>}
              </button>
            </div>
          )}

          <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-rose-100 p-2 text-rose-700"><FiTrash2 /></span>
              <div>
                <p className="font-bold text-rose-950">Delete registration</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  Permanently removes this registration. The person can register again with the same email.
                </p>
              </div>
            </div>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={busy !== null}
                className="mt-3 w-full rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
              >
                Delete...
              </button>
            ) : (
              <div className="mt-3 space-y-3">
                {hasPayment && (
                  <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                    <FiAlertTriangle className="mt-0.5 shrink-0" />
                    <span>
                      This registration has a verified payment ({money(p.amount)}
                      {p.transactionId ? `, transaction ${p.transactionId}` : ''}).
                      Deleting it does not refund the payment.
                    </span>
                  </div>
                )}

                {hasPayment && (
                  <input
                    value={typed}
                    onChange={(event) => setTyped(event.target.value)}
                    placeholder="Type DELETE to confirm"
                    className="w-full rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-rose-500"
                  />
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setConfirmDelete(false); setTyped(''); }}
                    disabled={busy !== null}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={onDelete}
                    disabled={busy !== null || !canDelete}
                    className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy === 'delete' ? 'Deleting...' : 'Yes, delete'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 p-4 text-right">
          <button
            type="button"
            onClick={onClose}
            disabled={busy !== null}
            className="rounded-xl bg-indigo-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-60"
          >
            Close
          </button>
        </div>
      </section>
    </div>
  );
}

export default function Batch01ParticipantsPage() {
  return <AdminGuard><Batch01ParticipantsDashboard /></AdminGuard>;
}

function Batch01ParticipantsDashboard() {
  const [rows, setRows] = useState<Participant[]>([]);
  const [overview, setOverview] = useState<Overview>(emptyOverview);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Participant | null>(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<ParticipantAction | null>(null);
  const [actionTargetId, setActionTargetId] = useState<string | null>(null);
  const [sheetBusy, setSheetBusy] = useState<'reminder' | 'delete' | null>(null);
  const actionTarget = rows.find((row) => row.id === actionTargetId) || null;
  const [refreshKey, setRefreshKey] = useState(0);
  const generation = useRef(0);
  const loadingMoreLock = useRef(false);
  const scrollBox = useRef<HTMLDivElement>(null);

  const [liveConnected, setLiveConnected] = useState(false);

  const liveRefreshRef = useRef<() => Promise<void>>(
    async () => {},
  );

  const handleDownloadReceipt = async (participant: Participant) => {
    if (downloadingReceiptId) return;

    setDownloadingReceiptId(participant.id);

    try {
      const response = await adminApi.get(
        `/course/batch-01/admin/participants/${participant.id}/receipt`,
        { responseType: 'blob' },
      );

      const url = window.URL.createObjectURL(response.data as Blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = `Research-Ustad-Receipt-${participant.registrationId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);

      toast.success('Payment receipt downloaded successfully.');
    } catch (error) {
      console.error('Receipt download failed:', error);
      toast.error('Unable to download payment receipt.');
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  const handleAction = async (participant: Participant, action: ParticipantAction) => {
    if (actionBusy) return;

    const config: Record<ParticipantAction, { path: string; question: string }> = {
      confirm: {
        path: 'confirm',
        question: `Confirm enrollment for ${participant.fullName}?`,
      },
      'payment-email': {
        path: 'resend-payment-email',
        question: `Resend the payment email to ${participant.email}?`,
      },
      'enrollment-email': {
        path: 'resend-enrollment-email',
        question: `Resend the enrollment email to ${participant.email}?`,
      },
      sms: {
        path: 'resend-sms',
        question: `Resend the SMS to ${participant.whatsapp}?`,
      },
    };

    if (!window.confirm(config[action].question)) return;

    setActionBusy(action);

    try {
      const response = await adminApi.post(
        `/course/batch-01/admin/participants/${participant.id}/${config[action].path}`,
      );

      toast.success(response.data?.message || 'Action completed successfully.');

      // The socket also refreshes every open admin tab; this makes this tab instant.
      await liveRefreshRef.current();
    } catch (error) {
      const message = (
        error as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;

      toast.error(
        Array.isArray(message)
          ? message.join(', ')
          : message || 'The requested action could not be completed.',
      );
    } finally {
      setActionBusy(null);
    }
  };

    const apiMessage = (error: unknown, fallback: string) => {
    const message = (
      error as { response?: { data?: { message?: string | string[] } } }
    )?.response?.data?.message;

    return Array.isArray(message) ? message.join(', ') : message || fallback;
  };

  const handleReminder = async (participant: Participant) => {
    if (sheetBusy) return;

    setSheetBusy('reminder');

    try {
      const response = await adminApi.post(
        `/course/batch-01/admin/participants/${participant.id}/reminder`,
      );

      toast.success(response.data?.message || 'Reminder sent');
      await liveRefreshRef.current();
    } catch (error) {
      toast.error(apiMessage(error, 'Unable to send the reminder.'));
    } finally {
      setSheetBusy(null);
    }
  };

  const handleDelete = async (participant: Participant) => {
    if (sheetBusy) return;

    setSheetBusy('delete');

    try {
      const response = await adminApi.delete(
        `/course/batch-01/admin/participants/${participant.id}`,
      );

      toast.success(response.data?.message || 'Registration deleted');

      setActionTargetId(null);
      setSelected((current) => (current?.id === participant.id ? null : current));

      await liveRefreshRef.current();
    } catch (error) {
      toast.error(apiMessage(error, 'Unable to delete the registration.'));
    } finally {
      setSheetBusy(null);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [search]);


  const requestPage = useCallback(
    async (
      n: number,
      signal?: AbortSignal,
    ): Promise<ApiResponse> => {
      try {
        const response = await adminApi.get<ApiResponse>(
          '/course/batch-01/admin/participant-records',
          {
            params: {
              page: n,
              limit: PAGE_SIZE,
              search: debouncedSearch,
              status,
            },
            signal,
          },
        );

        return response.data;
      } catch (error) {
        const code = (
          error as { response?: { status?: number } }
        )?.response?.status;

        if (code === 401 || code === 403) {
          throw new Error(
            'Admin session expired. Please sign in again.',
          );
        }

        throw error;
      }
    },
    [debouncedSearch, status],
  );


  useEffect(() => {
    const ticket = ++generation.current;
    const controller = new AbortController();
    loadingMoreLock.current = false;
    setLoading(true);
    setLoadingMore(false);
    setRows([]);
    setPage(0);
    setError('');
    scrollBox.current?.scrollTo({ top: 0 });

    void requestPage(1, controller.signal).then((result) => {
      if (ticket !== generation.current) return;
      setRows(result.rows);
      setTotal(result.total);
      setOverview(result.overview);
      setPage(1);
    }).catch((err) => {
      if (ticket !== generation.current || controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : 'Unable to load participants');
    }).finally(() => {
      if (ticket === generation.current) setLoading(false);
    });

    return () => { ++generation.current; controller.abort(); };
  }, [requestPage, refreshKey]);

  const fetchNextPage = useCallback(async () => {
    if (loadingMoreLock.current || loading || rows.length >= total || page === 0) return;
    loadingMoreLock.current = true;
    setLoadingMore(true);
    const ticket = generation.current;
    try {
      const result = await requestPage(page + 1);
      if (ticket !== generation.current) return;
      setRows((current) => {
        const ids = new Set(current.map((row) => row.id));
        return [...current, ...result.rows.filter((row) => !ids.has(row.id))];
      });
      setPage(page + 1);
      setTotal(result.total);
    } catch (err) {
      if (ticket === generation.current) setError(err instanceof Error ? err.message : 'Unable to load more');
    } finally {
      if (ticket === generation.current) { loadingMoreLock.current = false; setLoadingMore(false); }
    }
  }, [loading, rows.length, total, page, requestPage]);


    const refreshLiveRecords = useCallback(async () => {
      if (page < 1) return;

      const ticket = generation.current;
      const loadedPages = page;

      try {
        // Refresh every currently loaded 20-row page.
        // This preserves the internal table's scroll position.
        const results = await Promise.all(
          Array.from(
            { length: loadedPages },
            (_, index) => requestPage(index + 1),
          ),
        );

        if (ticket !== generation.current) return;

        const unique = new Map<string, Participant>();

        for (const result of results) {
          for (const participant of result.rows) {
            unique.set(participant.id, participant);
          }
        }

        const updatedRows = Array.from(unique.values());

        setRows(updatedRows);

        if (results.length > 0) {
          setTotal(results[0].total);
          setOverview(results[0].overview);
        }

        // Keep an opened detail modal synchronized.
        setSelected((current) => {
          if (!current) return null;

          return (
            updatedRows.find((row) => row.id === current.id) ||
            null
          );
        });

        setError('');
      } catch (error) {
        if (ticket !== generation.current) return;

        setError(
          error instanceof Error
            ? error.message
            : 'Live refresh failed',
        );
      }
    }, [page, requestPage]);

    useEffect(() => {
      liveRefreshRef.current = refreshLiveRecords;
    }, [refreshLiveRecords]);


  useEffect(() => {
    let stopped = false;
    let running = false;
    let rerun = false;

    let refreshTimer: ReturnType<typeof setTimeout> | null =
      null;

    function scheduleRefresh() {
      if (stopped) return;

      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }

      refreshTimer = setTimeout(() => {
        void runRefresh();
      }, 300);
    }

    async function runRefresh() {
      if (stopped) return;

      if (running) {
        rerun = true;
        return;
      }

      running = true;

      try {
        await liveRefreshRef.current();
      } finally {
        running = false;

        if (!stopped && rerun) {
          rerun = false;
          scheduleRefresh();
        }
      }
    }

    const socket = io('/batch-01-admin', {
      path: '/socket.io',
      transports: ['websocket'],
      autoConnect: false,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      withCredentials: true,
    });


    function onConnect() {
      if (stopped) return;

      // Connected at transport level, but waiting
      // for backend authentication confirmation.
      setLiveConnected(false);
    }

    function onCourseReady() {
      if (stopped) return;

      // Backend has authenticated the admin
      // and joined the private Socket.IO room.
      setLiveConnected(true);

      // Fetch any changes missed before joining.
      scheduleRefresh();
    }


    function onDisconnect() {
      if (stopped) return;

      setLiveConnected(false);
    }

    function onConnectError(error: Error) {
      if (stopped) return;

      setLiveConnected(false);

      console.warn(
        '[Batch-01 Dashboard] WebSocket:',
        error.message,
      );
    }

    function onCourseChanged() {
      scheduleRefresh();
    }

    socket.on('connect', onConnect);
    socket.on('batch01:ready', onCourseReady);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);

    socket.on('batch01:changed', onCourseChanged);

    socket.connect();

    // Reconcile occasionally in case an event was missed.
    const fallbackTimer = window.setInterval(() => {
      scheduleRefresh();
    }, 60000);

    return () => {
      stopped = true;

      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }

      window.clearInterval(fallbackTimer);

      socket.off('connect', onConnect);
      socket.off('batch01:ready', onCourseReady);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);

      socket.off('batch01:changed', onCourseChanged);

      socket.disconnect();
    };
  }, []);



  function onTableScroll(event: React.UIEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 220) void fetchNextPage();
  }

  function downloadLoadedCsv() {
    const headers = ['Registration ID', 'Full Name', 'Email', 'WhatsApp', 'University', 'Status', 'Course Fee', 'Coupon', 'Payment Method', 'Invoice', 'Transaction ID', 'Device Type', 'OS', 'Browser', 'Masked Network', 'Created At'];
    const csvCell = (value: unknown) => {
      let data = String(value ?? '');
      if (/^[\s]*[=+@\-\t\r]/.test(data)) data = `'${data}`;
      return `"${data.replace(/"/g, '""')}"`;
    };
    const content = [headers, ...rows.map((p) => [
      p.registrationId, p.fullName, p.email, p.whatsapp, p.universityName,
      p.status, p.amount, p.couponCode, p.paymentMethod, p.invoiceNumber,
      p.transactionId, p.deviceInfo?.type, p.deviceInfo?.os,
      p.deviceInfo?.browser, p.deviceInfo?.network, p.createdAt,
    ])].map((values) => values.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'batch-01-participants-loaded.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="flex h-[100dvh] min-h-[500px] flex-col overflow-hidden bg-[#F5F8FB] text-[#333456]">
      <header className="shrink-0 bg-gradient-to-r from-[#F5F8FB] via-[#F5F8FB] to-[#F5F8FB] px-4 py-4 text-[#333456] sm:px-7">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C99589]"><FiUsers /> Research Ustad · Batch 01</div>
            <h1 className="mt-1 truncate text-xl font-extrabold sm:text-2xl">Batch-01 Participant Management</h1>
          </div>
          <div className="hidden items-center gap-2 text-xs font-semibold text-gray-500 md:flex">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                liveConnected
                  ? 'bg-green-400'
                  : 'bg-amber-400'
              }`}
            />

            {liveConnected
            ? 'Live updates connected'
            : 'Live unavailable · Auto sync'}
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href="/admin" className="inline-flex items-center gap-2 rounded-xl bg-white text-[#3A5A78] px-3 py-2.5 text-sm font-bold hover:bg-gray-100"><FiArrowLeft /> <span className="hidden sm:inline">Admin</span></Link>
            <Link href="/admin/batch-01" className="rounded-xl bg-white text-[#3A5A78] px-3 py-2.5 text-sm font-bold hover:bg-gray-100">Settings &amp; Coupons</Link>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1600px] min-h-0 flex-1 flex-col gap-3 px-3 py-3 sm:px-6 sm:py-5">
        <div className="grid shrink-0 grid-cols-2 gap-2 lg:grid-cols-5 lg:gap-3">
          <Metric label="All Enrollments" value={overview.total.toLocaleString()} caption="Total Batch-01 registrations" icon={<FiUsers />} tone="indigo" />
          <Metric label="Awaiting Payment" value={overview.awaitingPayment.toLocaleString()} caption="Pending / initiating" icon={<FiClock />} tone="amber" />
          <Metric label="Payments Verified" value={overview.paid.toLocaleString()} caption="Paid or confirmed" icon={<FiCreditCard />} tone="sky" />
          <Metric label="Confirmed" value={overview.confirmed.toLocaleString()} caption="Enrollment complete" icon={<FiCheckCircle />} tone="emerald" />
          <div className="col-span-2 lg:col-span-1"><Metric label="Batch-01 Revenue" value={money(overview.revenue)} caption="Verified Batch-01 fees" icon={<FiCreditCard />} tone="emerald" /></div>
        </div>

        <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 sm:px-5">
            <div>
              <h2 className="text-sm font-extrabold text-[#333456] sm:text-base">Participant Records</h2>
              <p className="text-xs text-gray-500">Showing {rows.length} of {total.toLocaleString()} matches · Scroll inside the table to load 20 more</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative">
                <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, ID..." maxLength={80}
                  className="w-40 rounded-xl border border-gray-200 bg-[#F5F8FB] py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#3A5A78] sm:w-56" />
              </label>
              <label className="relative flex items-center gap-2 rounded-xl border border-gray-200 bg-[#F5F8FB] px-3 py-2.5 text-xs">
                <FiFilter className="text-gray-500" />
                <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="bg-transparent font-bold outline-none">
                  <option value="all">All statuses</option><option value="draft">Draft</option><option value="initiating">Initiating</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="confirmed">Confirmed</option>
                </select>
              </label>
              <button type="button" onClick={() => setRefreshKey((n) => n + 1)} title="Refresh" className="rounded-xl border border-gray-200 p-2.5 text-gray-600 hover:bg-gray-100"><FiRefreshCw /></button>
              <button type="button" onClick={downloadLoadedCsv} disabled={rows.length === 0} title="Export currently loaded rows (not all matches)" className="flex items-center gap-2 rounded-xl bg-[#3A5A78] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#333456] disabled:opacity-50"><FiDownload /> Loaded CSV</button>
            </div>
          </div>

          {error && <div role="alert" className="shrink-0 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">{error}</div>}

          <div ref={scrollBox} onScroll={onTableScroll} className="min-h-0 flex-1 overflow-auto overscroll-contain" tabIndex={0} aria-label="Scrollable Batch-01 participants table">
            <table className="w-full min-w-[1540px] border-separate border-spacing-0 text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[#F5F8FB] text-xs font-bold uppercase tracking-wide text-gray-500 shadow-sm">
                <tr>
                  {['Registration ID', 'Participant', 'Contact', 'University / Academic', 'Payment', 'Coupon', 'Device', 'Registered', 'Details', 'Action'].map((name) => (
                    <th key={name} scope="col" className="border-b border-gray-200 px-4 py-4">{name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((p, index) => (
                  <tr key={p.id} className={`${index % 2 ? 'bg-[#F5F8FB]/60' : 'bg-white'} transition hover:bg-[#F5F8FB]/70`}>
                    <td className="whitespace-nowrap px-4 py-4 font-mono text-xs font-bold text-[#3A5A78]">{p.registrationId}</td>
                    <td className="px-4 py-4"><p className="max-w-[175px] truncate font-bold text-[#333456]" title={p.fullName}>{p.fullName}</p><span className="text-xs text-gray-500">{p.academicStatus || '—'}</span></td>
                    <td className="px-4 py-4"><div className="flex items-center gap-2 text-xs"><FiMail className="shrink-0 text-[#3A5A78]" /> <span title={p.email} className="max-w-[185px] truncate">{p.email}</span></div><div className="mt-1 flex items-center gap-2 text-xs text-gray-500"><FiPhone className="shrink-0" /> {p.whatsapp}</div></td>
                    <td className="px-4 py-4"><p className="max-w-[160px] truncate text-xs font-semibold" title={p.universityName}>{p.universityName}</p><p className="mt-1 max-w-[160px] truncate text-xs text-gray-500">{p.researchLevel}</p></td>
                    <td className="whitespace-nowrap px-4 py-4"><StatusPill status={p.status} /><p className="mt-2 text-xs font-bold text-gray-700">{money(p.amount)} <span className="font-normal text-gray-500">{p.paymentMethod || ''}</span></p></td>
                    <td className="px-4 py-4"><span className="text-xs font-semibold text-gray-700">{p.couponCode || '—'}</span><p className="text-xs text-green-700">{p.discountAmount ? `−${money(p.discountAmount)}` : ''}</p></td>
                    <td className="px-4 py-4"><div className="flex items-center gap-2 text-xs font-semibold text-gray-700"><FiMonitor className="shrink-0 text-[#3A5A78]" />{p.deviceInfo?.type || 'Not captured'}</div><p className="mt-1 max-w-[160px] truncate text-xs text-gray-500" title={p.deviceInfo?.browser}>{[p.deviceInfo?.browser, p.deviceInfo?.os].filter(Boolean).join(' · ') || 'Earlier registration'}</p></td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-500">{formatDate(p.createdAt)}</td>
                    <td className="px-4 py-4"><button type="button" onClick={() => setSelected(p)} className="rounded-lg border border-gray-200 bg-[#F5F8FB] px-3 py-2 text-xs font-bold text-[#3A5A78] hover:bg-gray-100">View Details</button></td>
                    <td className="px-4 py-4"><button type="button" onClick={() => setActionTargetId(p.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">Action <FiChevronDown /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {loading && <div className="flex h-48 items-center justify-center gap-3 text-sm text-gray-500"><FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading participants...</div>}
            {!loading && !error && rows.length === 0 && <div className="flex h-48 items-center justify-center text-sm text-gray-500">No participants found for this filter.</div>}
            {loadingMore && <div className="flex items-center justify-center gap-2 py-5 text-xs text-[#3A5A78]"><FiRefreshCw className="animate-spin" /> Loading next 20...</div>}
            {!loading && rows.length > 0 && rows.length >= total && <div className="border-t border-gray-100 py-4 text-center text-xs text-gray-500">All matching participants loaded</div>}
          </div>
          <div className="flex shrink-0 items-center justify-between border-t border-gray-100 bg-[#F5F8FB] px-4 py-2.5 text-xs text-gray-500">
            <span>Only administrators can view these records</span>
            <span className="font-semibold">{rows.length} / {total} loaded</span>
          </div>
        </section>
      </div>

      {selected && (
        <ParticipantDetails
          participant={selected}
          onClose={() => setSelected(null)}
          onDownloadReceipt={() => handleDownloadReceipt(selected)}
          downloadingReceipt={downloadingReceiptId === selected.id}
          onAction={(action) => handleAction(selected, action)}
          actionBusy={actionBusy}
        />
      )}

        {actionTarget && (
        <ActionSheet
          participant={actionTarget}
          busy={sheetBusy}
          onClose={() => setActionTargetId(null)}
          onReminder={() => handleReminder(actionTarget)}
          onDelete={() => handleDelete(actionTarget)}
        />
      )}
    </main>
  );
}


