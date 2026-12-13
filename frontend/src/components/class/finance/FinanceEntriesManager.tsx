// frontend/src/components/class/finance/FinanceEntriesManager.tsx
//
// Investment or Earning list: totals, search, filters, add / edit / delete,
// invoice preview and CSV.

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiDownload, FiEdit2, FiPlus, FiRefreshCw, FiSearch, FiTrash2 } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { downloadCsv } from '@/lib/class/csv';
import {
  deleteFinance,
  listFinance,
  type FinanceEntry,
  type FinanceKind,
  type FinanceList,
} from '@/lib/class/classFinanceApi';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import { Stat } from '../reports/ReportCharts';
import { useClassUser } from '../shared/ClassGuard';
import ModalFrame from '../shared/ModalFrame';
import FinanceEntryModal from './FinanceEntryModal';
import {
  FinanceTabs,
  InvoiceChips,
  PeriodPicker,
  canManageFinance,
  dayLabel,
  dollars,
  periodRange,
  taka,
  type Period,
} from './financeUi';

const TEXT: Record<FinanceKind, { title: string; text: string; add: string; empty: string }> = {
  investment: {
    title: 'Investment',
    text: 'Money spent on Research Ustad — equipment, hosting, domain, development and more. Add the invoice when you have it.',
    add: 'Add investment',
    empty: 'No investment records for this period.',
  },
  earning: {
    title: 'Earning',
    text: 'Money that actually reached our account (settled amount). Add each settlement by hand, with its statement if you have one.',
    add: 'Add earning',
    empty: 'No earning records yet. Add a settled amount to start.',
  },
};

export default function FinanceEntriesManager({ kind }: { kind: FinanceKind }) {
  const user = useClassUser();
  const manage = canManageFinance(user);
  const text = TEXT[kind];
  const isInvestment = kind === 'investment';

  const [period, setPeriod] = useState<Period>({ key: 'all', from: '', to: '' });
  const [category, setCategory] = useState('');
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<FinanceList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<FinanceEntry | 'new' | null>(null);
  const [deleting, setDeleting] = useState<FinanceEntry | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setSearch(searchText.trim()), 300);
    return () => window.clearTimeout(t);
  }, [searchText]);

  const range = periodRange(period);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await listFinance({ kind, ...range, search, category }));
    } catch (e) {
      setError(apiError(e, 'Could not load the records.'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, range.from, range.to, search, category]);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteFinance(deleting.id);
      toast.success('Deleted.');
      setDeleting(null);
      void load();
    } catch (e) {
      toast.error(apiError(e, 'Could not delete.'));
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    if (!data) return;
    const head = isInvestment
      ? ['Date', 'Product / service', 'Purpose', 'Amount (BDT)', 'Amount (USD)', 'Paid by', 'Method', 'Reference', 'Next payment', 'Valid until', 'Invoices', 'Note']
      : ['Date', 'Title', 'Source', 'Settled (BDT)', 'Before fees (BDT)', 'Fee (BDT)', 'Amount (USD)', 'Method', 'Reference', 'Invoices', 'Note'];
    const rows = data.rows.map((r) =>
      isInvestment
        ? [r.date.slice(0, 10), r.title, r.category, r.amountBdt, r.amountUsd, r.paidBy, r.method, r.reference, r.nextPaymentDate?.slice(0, 10) ?? '', r.validUntil?.slice(0, 10) ?? '', r.attachments.length, r.note]
        : [r.date.slice(0, 10), r.title, r.category, r.amountBdt, r.grossBdt, r.feeBdt, r.amountUsd, r.method, r.reference, r.attachments.length, r.note],
    );
    downloadCsv(`research-ustad-${kind}-${new Date().toISOString().slice(0, 10)}.csv`, [head, ...rows]);
  }

  const totals = data?.totals;
  const feeTotal = data?.rows.reduce((s, r) => s + (r.feeBdt ?? 0), 0) ?? 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C99589]">Investment &amp; Earning</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-[#263D55]">{text.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">{text.text}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
          <button type="button" onClick={exportCsv} disabled={!data?.rows.length} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <FiDownload aria-hidden="true" /> CSV
          </button>
          {manage && (
            <button type="button" onClick={() => setEditing('new')} className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#3A5A78]">
              <FiPlus aria-hidden="true" /> {text.add}
            </button>
          )}
        </div>
      </div>

      <FinanceTabs />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={isInvestment ? 'Total invested' : 'Total settled'} value={taka(totals?.amountBdt ?? 0)} tone={isInvestment ? 'warn' : 'good'} />
        <Stat label="Records" value={totals?.count ?? 0} />
        {isInvestment ? (
          <Stat label="Paid in US$" value={dollars(totals?.amountUsd ?? 0)} hint="Hosting, domain and other dollar bills" />
        ) : (
          <Stat label="Gateway / bank fees" value={taka(feeTotal)} hint="Only where “before fees” is filled in" />
        )}
        <Stat label="Without invoice" value={totals?.withoutInvoice ?? 0} tone={(totals?.withoutInvoice ?? 0) > 0 ? 'warn' : 'good'} hint="Add the invoice when you can" />
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <label className="relative min-w-[14rem] flex-1">
          <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search name, purpose, reference, note…"
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-hidden focus:border-[#3A5A78]"
          />
        </label>
        <select aria-label={isInvestment ? 'Purpose' : 'Source'} value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 outline-hidden">
          <option value="">{isInvestment ? 'All purposes' : 'All sources'}</option>
          {data?.categories.map((c) => <option key={c} value={c}>{c}</option>)}
          <option value="—">Not set</option>
        </select>
        <PeriodPicker value={period} onChange={setPeriod} />
      </div>

      <ErrorBox message={error} />

      {data && !data.rows.length && !loading && <EmptyBox>{text.empty}</EmptyBox>}

      {data && data.rows.length > 0 && (
        <>
          {/* Phones: cards */}
          <ul className="space-y-3 md:hidden">
            {data.rows.map((r) => (
              <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-[#263D55]">{r.title}</p>
                    <p className="text-xs text-slate-500">{dayLabel(r.date)}{r.category ? ` · ${r.category}` : ''}</p>
                  </div>
                  <p className={`shrink-0 font-display text-lg font-extrabold ${isInvestment ? 'text-rose-600' : 'text-emerald-700'}`}>{taka(r.amountBdt)}</p>
                </div>
                <Details entry={r} />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <InvoiceChips files={r.attachments} compact />
                  {manage && <RowActions onEdit={() => setEditing(r)} onDelete={() => setDeleting(r)} />}
                </div>
              </li>
            ))}
          </ul>

          {/* Larger screens: table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft md:block">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">{isInvestment ? 'Product / service' : 'Earning'}</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">{isInvestment ? 'Renewal' : 'Fee'}</th>
                  <th className="px-4 py-3">Invoices</th>
                  {manage && <th className="px-4 py-3" />}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100 align-top hover:bg-slate-50/60">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{dayLabel(r.date)}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#263D55]">{r.title}</p>
                      <p className="text-xs text-slate-500">
                        {[r.category, r.paidBy && `Paid by ${r.paidBy}`, r.method, r.reference && `#${r.reference}`].filter(Boolean).join(' · ') || '—'}
                      </p>
                      {r.note && <p className="mt-1 max-w-md text-xs italic text-slate-500">{r.note}</p>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <p className={`font-bold ${isInvestment ? 'text-rose-600' : 'text-emerald-700'}`}>{taka(r.amountBdt)}</p>
                      {r.amountUsd ? <p className="text-xs text-slate-500">{dollars(r.amountUsd)}</p> : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                      {isInvestment ? (
                        r.nextPaymentDate ? <RenewalBadge iso={r.nextPaymentDate} /> : '—'
                      ) : r.feeBdt !== null ? (
                        <span>{taka(r.feeBdt)} <span className="text-slate-400">of {taka(r.grossBdt)}</span></span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3"><InvoiceChips files={r.attachments} /></td>
                    {manage && (
                      <td className="px-4 py-3"><RowActions onEdit={() => setEditing(r)} onDelete={() => setDeleting(r)} /></td>
                    )}
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 bg-[#F5F8FB] font-bold text-[#263D55]">
                <tr>
                  <td className="px-4 py-3" colSpan={2}>Total ({data.totals.count})</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {taka(data.totals.amountBdt)}
                    {data.totals.amountUsd ? <span className="block text-xs font-semibold text-slate-500">{dollars(data.totals.amountUsd)}</span> : null}
                  </td>
                  <td colSpan={manage ? 3 : 2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}

      {editing && (
        <FinanceEntryModal
          kind={kind}
          entry={editing === 'new' ? null : editing}
          categories={data?.categories ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}

      {deleting && (
        <ModalFrame
          eyebrow="Delete"
          title={deleting.title}
          onClose={() => setDeleting(null)}
          busy={busy}
          footer={
            <>
              <button type="button" onClick={() => setDeleting(null)} disabled={busy} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600">Cancel</button>
              <button type="button" onClick={() => void remove()} disabled={busy} className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60">
                {busy ? 'Deleting…' : 'Delete for good'}
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            {taka(deleting.amountBdt)} on {dayLabel(deleting.date)} will be removed from the records and the report
            {deleting.attachments.length ? `, together with its ${deleting.attachments.length} invoice file(s)` : ''}. This cannot be undone.
          </p>
        </ModalFrame>
      )}
    </div>
  );
}

function Details({ entry }: { entry: FinanceEntry }) {
  const bits = [
    entry.amountUsd ? dollars(entry.amountUsd) : '',
    entry.paidBy && `Paid by ${entry.paidBy}`,
    entry.method,
    entry.reference && `#${entry.reference}`,
    entry.feeBdt !== null ? `Fee ${taka(entry.feeBdt)}` : '',
  ].filter(Boolean);

  return (
    <div className="mt-2 space-y-1 text-xs text-slate-500">
      {bits.length > 0 && <p>{bits.join(' · ')}</p>}
      {entry.nextPaymentDate && <RenewalBadge iso={entry.nextPaymentDate} />}
      {entry.note && <p className="italic">{entry.note}</p>}
    </div>
  );
}

function RenewalBadge({ iso }: { iso: string }) {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
  const tone = days < 0 ? 'bg-slate-100 text-slate-500' : days <= 30 ? 'bg-red-50 text-red-700' : days <= 90 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700';
  const when = days < 0 ? 'was due' : days === 0 ? 'due today' : `in ${days} days`;

  return (
    <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${tone}`}>
      {dayLabel(iso)} · {when}
    </span>
  );
}

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex gap-1.5">
      <button type="button" onClick={onEdit} title="Edit" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50">
        <FiEdit2 aria-hidden="true" />
        <span className="sr-only">Edit</span>
      </button>
      <button type="button" onClick={onDelete} title="Delete" className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50">
        <FiTrash2 aria-hidden="true" />
        <span className="sr-only">Delete</span>
      </button>
    </div>
  );
}
