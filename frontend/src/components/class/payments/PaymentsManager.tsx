// frontend/src/components/class/payments/PaymentsManager.tsx
//
// Admin payments (payments.manage): income summary, payment list, receipts
// and CSV, one batch at a time (Batch-01 first). Read only. Confirming a
// registration, reminders and deleting stay in Batch Management.

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiDownload, FiRefreshCw, FiSearch, FiSend } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  exportPayments,
  getPaymentBatches,
  getPayments,
  getPaymentsOverview,
  type PaymentBatch,
  type PaymentEnv,
  type PaymentFilters,
  type PaymentsList,
  type PaymentsOverview,
  type PaymentStatusFilter,
} from '@/lib/class/classPaymentsApi';
import { downloadCsv } from '@/lib/class/csv';
import { formatDay } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import { ChartCard, ColumnChart, Stat } from '../reports/ReportCharts';
import { ReceiptButton, StatusPill, taka } from './paymentUi';
import Avatar from '../shared/Avatar';
import { useClassUser } from '../shared/ClassGuard';

const ENVS: { key: PaymentEnv; label: string }[] = [
  { key: 'live', label: 'Live' },
  { key: 'sandbox', label: 'Test' },
  { key: 'all', label: 'All' },
];

const STATUSES: { key: PaymentStatusFilter; label: string }[] = [
  { key: 'received', label: 'Received' },
  { key: 'paid', label: 'Needs confirmation' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'awaiting', label: 'Awaiting payment' },
  { key: 'draft', label: 'Not started' },
  { key: 'all', label: 'All' },
];

const monthLabel = (month: string) => {
  const [year, number] = month.split('-').map(Number);

  return new Date(Date.UTC(year, number - 1, 1)).toLocaleDateString('en-GB', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });
};

export default function PaymentsManager() {
  const me = useClassUser();
  const canMessage = me.role === 'super_admin' || me.permissions.includes('outreach.manage');
  const [batches, setBatches] = useState<PaymentBatch[]>([]);
  const [batch, setBatch] = useState('batch-01');
  const [env, setEnv] = useState<PaymentEnv>('live');
  const [status, setStatus] = useState<PaymentStatusFilter>('received');
  const [lms, setLms] = useState<PaymentFilters['lms']>('');
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [overview, setOverview] = useState<PaymentsOverview | null>(null);
  const [list, setList] = useState<PaymentsList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const filters: PaymentFilters = { batch, status, env, lms, search };

  useEffect(() => {
    getPaymentBatches()
      .then(setBatches)
      .catch(() => setBatches([]));
  }, []);

  // Search waits a moment after typing.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchText.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchText]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [o, l] = await Promise.all([
        getPaymentsOverview(env, batch),
        getPayments({ batch, status, env, lms, search }, page),
      ]);

      setOverview(o);
      setList(l);
    } catch (err) {
      setError(apiError(err, 'Unable to load the payments.'));
    } finally {
      setLoading(false);
    }
  }, [batch, env, status, lms, search, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function exportCsv() {
    setExporting(true);

    try {
      const { rows, truncated } = await exportPayments(filters);

      downloadCsv(`payments-${batch}-${env}-${status}.csv`, [
        [
          'Student ID', 'Name', 'Email', 'Status', 'Environment', 'Amount', 'Original amount', 'Discount',
          'Coupon', 'Fee type', 'Method', 'Transaction ID', 'Invoice', 'Paid at', 'Confirmed at', 'LMS account', 'LMS batches',
        ],
        ...rows.map((r) => [
          r.registrationId, r.fullName, r.email, r.status, r.environment, r.amount, r.originalAmount, r.discountAmount,
          r.couponCode, r.pricingType, r.paymentMethod, r.transactionId, r.invoiceNumber, r.paidAt, r.confirmedAt,
          r.lms.account ? (r.lms.disabled ? 'disabled' : 'yes') : 'no', r.lms.batches.join(' '),
        ]),
      ]);

      toast.success(truncated ? 'Saved the first 5000 rows only' : `Saved ${rows.length} rows`);
    } catch (err) {
      toast.error(apiError(err, 'Unable to export.'));
    } finally {
      setExporting(false);
    }
  }

  const change = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  const totalPages = list ? Math.max(1, Math.ceil(list.total / list.pageSize)) : 1;
  const money = (n: number) => taka(n, overview?.currency);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Payments</h1>
          <p className="mt-1 text-sm text-slate-500">
            Money received for the course, one batch at a time. This page only shows it. To confirm an enrollment or
            send a reminder, use{' '}
            <Link href="/class/admin/batch-management" className="font-semibold text-[#3A5A78] underline">
              Batch Management
            </Link>
            .
          </p>
          {batches.length > 1 && (
            <div role="group" aria-label="Batch" className="mt-3 flex flex-wrap gap-2">
              {batches.map((b) => (
                <button
                  key={b.key}
                  type="button"
                  aria-pressed={batch === b.key}
                  onClick={() => change(setBatch)(b.key)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                    batch === b.key
                      ? 'border-[#263D55] bg-[#263D55] text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-[#F5F8FB]'
                  }`}
                >
                  {b.batchName}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Payment mode" className="flex rounded-xl border border-slate-200 bg-white p-1">
            {ENVS.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={env === item.key}
                onClick={() => change(setEnv)(item.key)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                  env === item.key ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-[#F5F8FB]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {env !== 'live' && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {env === 'sandbox'
            ? 'You are looking at test (sandbox) payments. They are not real income.'
            : 'These numbers include test (sandbox) payments, so they are not real income.'}
        </p>
      )}

      <ErrorBox message={error} />

      {overview && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Summary">
            <Stat label="Collected" value={money(overview.collected)} hint={`${overview.counts.received} payments · average ${money(overview.average)}`} tone="good" />
            <Stat label="Needs confirmation" value={overview.counts.needsConfirmation} hint="Paid, enrollment not confirmed yet" tone={overview.counts.needsConfirmation ? 'warn' : 'normal'} />
            <Stat label="Awaiting payment" value={overview.counts.awaiting} hint={`${overview.counts.draft} only started the form`} />
            <Stat label="Discounts given" value={money(overview.discount)} hint={`${overview.pricing.withCoupon} paid with a coupon`} />
            <Stat label="Early bird / regular" value={`${overview.pricing.earlyBird} / ${overview.pricing.regular}`} hint="Paid registrations" />
            <Stat label="Confirmed students" value={overview.counts.confirmed} />
            <Stat label="With an LMS account" value={overview.lms.withAccount} hint="Confirmed students who can log in" tone="good" />
            <Stat label="No LMS account yet" value={overview.lms.withoutAccount} hint="Confirmed, but never registered" tone={overview.lms.withoutAccount ? 'warn' : 'normal'} />
          </section>

          {overview.lms.withoutAccount > 0 && canMessage && batch === 'batch-01' && (
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="min-w-0 flex-1 text-sm text-amber-900">
                <p className="font-bold">
                  {overview.lms.withoutAccount} confirmed {overview.lms.withoutAccount === 1 ? 'student has' : 'students have'} no LMS account yet.
                </p>
                <p className="text-amber-800">Send them a short message with the student dashboard link so they create an account and update their profile.</p>
              </div>
              <Link
                href="/class/admin/outreach/compose?invite=lms"
                className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-5 py-3 text-sm font-bold text-white hover:bg-[#1d3045]"
              >
                <FiSend aria-hidden="true" /> Message them
              </Link>
            </div>
          )}

          <section className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ChartCard title="Money received" text="Last 6 months, by payment date (Bangladesh time).">
                <ColumnChart
                  ariaLabel="Money received per month"
                  unit=" ৳"
                  max={1}
                  data={overview.byMonth.map((m) => ({
                    label: monthLabel(m.month),
                    value: m.amount,
                    title: `${monthLabel(m.month)}: ${money(m.amount)} from ${m.count} payment${m.count === 1 ? '' : 's'}`,
                  }))}
                />
              </ChartCard>
            </div>

            <ChartCard title="Payment methods">
              {overview.byMethod.length === 0 ? (
                <p className="text-sm text-slate-500">No payments yet.</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {overview.byMethod.map((m) => (
                    <li key={m.method} className="flex items-center justify-between gap-3">
                      <span className="truncate font-semibold text-slate-700">{m.method}</span>
                      <span className="shrink-0 text-slate-500">
                        {m.count} · <strong className="text-slate-900">{money(m.amount)}</strong>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {overview.topCoupons.length > 0 && (
                <>
                  <h4 className="mb-2 mt-6 text-xs font-bold uppercase tracking-wider text-slate-500">Top coupons</h4>
                  <ul className="space-y-2 text-sm">
                    {overview.topCoupons.map((c) => (
                      <li key={c.code} className="flex items-center justify-between gap-3">
                        <span className="truncate font-mono text-xs font-bold text-slate-700">{c.code}</span>
                        <span className="shrink-0 text-slate-500">{c.count} used · {money(c.discount)} off</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </ChartCard>
          </section>
        </>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-soft">
          <div className="flex flex-wrap gap-1">
            {STATUSES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => change(setStatus)(item.key)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  status === item.key ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-[#F5F8FB]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="LMS account"
              value={lms}
              onChange={(e) => change(setLms)(e.target.value as PaymentFilters['lms'])}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-hidden"
            >
              <option value="">Any LMS account</option>
              <option value="linked">Has an LMS account</option>
              <option value="none">Confirmed, no LMS account</option>
            </select>

            <label className="relative">
              <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                maxLength={80}
                placeholder="Name, ID, email, transaction"
                aria-label="Search payments"
                className="w-64 rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-hidden focus:border-[#3A5A78]"
              />
            </label>

            <button
              type="button"
              onClick={() => void exportCsv()}
              disabled={exporting || !list || list.total === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <FiDownload aria-hidden="true" /> {exporting ? 'Preparing...' : 'CSV'}
            </button>
          </div>
        </div>

        {list && list.rows.length === 0 && <EmptyBox>No payment matches this view.</EmptyBox>}

        {list && list.rows.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft">
            <table className="w-full min-w-4xl text-left text-sm">
              <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">LMS</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.rows.map((row) => (
                  <tr key={row.id} className="align-top hover:bg-[#F5F8FB]/60">
                    <td className="px-4 py-3.5">
                      <div className="flex items-start gap-3">
                        <Avatar userId={row.lms.userId ?? ''} name={row.fullName} avatar={row.lms.avatar ?? null} size={36} />
                        <div className="min-w-0">
                          <p className="wrap-break-word font-semibold text-slate-800">{row.fullName}</p>
                          <p className="font-mono text-xs text-slate-500">{row.registrationId}</p>
                          <p className="break-all text-xs text-slate-400">{row.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <p className="font-bold text-slate-900">{taka(row.amount, overview?.currency)}</p>
                      {row.discountAmount > 0 && (
                        <p className="text-xs text-slate-500">
                          <s>{taka(row.originalAmount, overview?.currency)}</s> −{taka(row.discountAmount, overview?.currency)}
                          {row.couponCode && <span className="ml-1 font-mono font-bold">{row.couponCode}</span>}
                        </p>
                      )}
                      {row.pricingType && (
                        <p className="text-xs text-slate-400">{row.pricingType === 'early_bird' ? 'Early bird' : 'Regular'}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-700">{row.paymentMethod ?? '—'}</p>
                      {row.transactionId && <p className="break-all font-mono text-xs text-slate-400">{row.transactionId}</p>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                      {row.paidAt ? formatDay(row.paidAt) : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusPill status={row.status} />
                      {row.environment === 'sandbox' && (
                        <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">TEST</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {row.lms.account ? (
                        <>
                          <span className={`font-bold ${row.lms.disabled ? 'text-red-600' : 'text-emerald-700'}`}>
                            {row.lms.disabled ? 'Disabled' : 'Has account'}
                          </span>
                          {row.lms.batches.length > 0 && <p className="text-slate-500">{row.lms.batches.join(', ')}</p>}
                        </>
                      ) : (
                        <span className="text-slate-400">{row.status === 'confirmed' ? 'Not registered' : '—'}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {row.canReceipt ? (
                        <ReceiptButton
                          compact
                          source={{ kind: 'admin', id: row.id, batch }}
                          fileName={`Research-Ustad-Receipt-${row.registrationId}.pdf`}
                        />
                      ) : (
                        <span className="text-xs text-slate-400">After confirmation</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {list && list.total > list.pageSize && (
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>
              Page {list.page} of {totalPages} · {list.total} payments
            </span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-semibold disabled:opacity-40">
                Previous
              </button>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-semibold disabled:opacity-40">
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}