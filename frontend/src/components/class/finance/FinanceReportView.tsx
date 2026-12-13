// frontend/src/components/class/finance/FinanceReportView.tsx
//
// Investment & Earning report: balance, money in / out, monthly cash flow,
// where the money went, who invested, renewals coming up, yearly summary
// and the full ledger with running balance. Every invoice can be previewed.

'use client';

import { useCallback, useEffect, useState } from 'react';
import { FiAlertTriangle, FiDownload, FiPrinter, FiRefreshCw } from 'react-icons/fi';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { apiError } from '@/lib/class/classApi';
import { downloadCsv } from '@/lib/class/csv';
import { getFinanceReport, type FinanceReport, type GroupRow } from '@/lib/class/classFinanceApi';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import { ChartCard, Stat } from '../reports/ReportCharts';
import {
  FinanceTabs,
  InvoiceChips,
  PeriodPicker,
  dayLabel,
  dollars,
  monthLabel,
  periodRange,
  taka,
  takaShort,
  type Period,
} from './financeUi';

const PERIOD_TEXT: Record<Period['key'], string> = {
  all: 'All time',
  this_year: 'This year',
  last_year: 'Last year',
  last_12: 'Last 12 months',
  custom: 'Custom dates',
};

export default function FinanceReportView() {
  const [period, setPeriod] = useState<Period>({ key: 'all', from: '', to: '' });
  const [report, setReport] = useState<FinanceReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const range = periodRange(period);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setReport(await getFinanceReport(range));
    } catch (e) {
      setError(apiError(e, 'Could not load the report.'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.from, range.to]);

  useEffect(() => {
    void load();
  }, [load]);

  function exportLedger() {
    if (!report) return;
    downloadCsv(`research-ustad-ledger-${new Date().toISOString().slice(0, 10)}.csv`, [
      ['Date', 'Type', 'Title', 'Purpose / source', 'Money in (BDT)', 'Money out (BDT)', 'USD', 'Balance (BDT)', 'Invoices'],
      ...report.ledger.map((r) => [
        r.date.slice(0, 10),
        r.kind === 'earning' ? 'Earning' : 'Investment',
        r.title,
        r.category,
        r.kind === 'earning' ? r.amountBdt : '',
        r.kind === 'investment' ? r.amountBdt : '',
        r.amountUsd,
        r.balance,
        r.attachments.length,
      ]),
    ]);
  }

  const s = report?.summary;
  const all = report?.allTime;
  const recovered = all && all.investmentBdt > 0 ? Math.min(100, (all.earningBdt / all.investmentBdt) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C99589]">Investment &amp; Earning</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-[#263D55]">Finance report</h1>
          <p className="mt-1 text-sm text-slate-500">
            {PERIOD_TEXT[period.key]}
            {report ? ` · made ${new Date(report.generatedAt).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' })}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <PeriodPicker value={period} onChange={setPeriod} />
          <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
          <button type="button" onClick={exportLedger} disabled={!report?.ledger.length} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <FiDownload aria-hidden="true" /> CSV
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#3A5A78]">
            <FiPrinter aria-hidden="true" /> Print / PDF
          </button>
        </div>
      </div>

      <FinanceTabs />
      <ErrorBox message={error} />

      {report && s && all && (
        <>
          {/* Balance */}
          <section className="overflow-hidden rounded-3xl bg-[#263D55] text-white shadow-card">
            <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.3fr_1fr]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F0C9BE]">Current balance · all time</p>
                <p className={`mt-2 font-display text-4xl font-extrabold sm:text-5xl ${all.balanceBdt < 0 ? 'text-[#F0C9BE]' : 'text-emerald-300'}`}>
                  {taka(all.balanceBdt)}
                </p>
                <p className="mt-2 text-sm text-slate-300">
                  Earning {taka(all.earningBdt)} − Investment {taka(all.investmentBdt)}
                  {all.firstDate ? ` · since ${dayLabel(all.firstDate)}` : ''}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {all.balanceBdt < 0
                    ? 'Negative = the money put in has not come back yet.'
                    : 'Positive = earnings are more than everything invested.'}
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">Investment recovered</p>
                <p className="mt-1 font-display text-3xl font-extrabold">{all.investmentBdt > 0 ? `${recovered.toFixed(1)}%` : '—'}</p>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={Math.round(recovered)} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-emerald-400" style={{ width: `${recovered}%` }} />
                </div>
                <p className="mt-2 text-xs text-slate-300">
                  {all.balanceBdt < 0 ? `${taka(-all.balanceBdt)} more earning needed to cover the investment.` : 'All investment has been recovered.'}
                </p>
              </div>
            </div>
          </section>

          {/* Period numbers */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Invested (period)" value={taka(s.investmentBdt)} tone="warn" hint={`${s.investmentCount} records${s.investmentUsd ? ` · ${dollars(s.investmentUsd)} in dollars` : ''}`} />
            <Stat label="Earned (period)" value={taka(s.earningBdt)} tone="good" hint={`${s.earningCount} settlements${s.feesBdt ? ` · fees ${taka(s.feesBdt)}` : ''}`} />
            <Stat label="Net (period)" value={taka(s.netBdt)} tone={s.netBdt < 0 ? 'warn' : 'good'} hint={s.recoveryPercent !== null ? `Earning is ${s.recoveryPercent}% of investment` : undefined} />
            <Stat
              label="Without invoice"
              value={s.withoutInvoice}
              tone={s.withoutInvoice ? 'warn' : 'good'}
              hint={s.largestInvestment ? `Largest: ${s.largestInvestment.title} (${taka(s.largestInvestment.amountBdt)})` : undefined}
            />
          </div>

          {!report.ledger.length ? (
            <EmptyBox>No records in this period.</EmptyBox>
          ) : (
            <>
              {/* Cash flow */}
              <ChartCard title="Monthly cash flow" text="Money out (investment) and money in (earning) each month; the line is the balance at the end of the month.">
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={report.months.map((m) => ({ ...m, label: monthLabel(m.month) }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={{ stroke: '#CBD5E1' }} />
                      <YAxis tickFormatter={takaShort} tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} width={56} />
                      <Tooltip formatter={(value, name) => [taka(Number(value ?? 0)), String(name)]} contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="investment" name="Investment" fill="#E11D48" radius={[6, 6, 0, 0]} maxBarSize={36} />
                      <Bar dataKey="earning" name="Earning" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={36} />
                      <Line type="monotone" dataKey="balance" name="Balance" stroke="#263D55" strokeWidth={2.5} dot={{ r: 3 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <div className="grid gap-6 lg:grid-cols-2">
                <ChartCard title="Where the money went" text="Investment by purpose.">
                  <ShareBars rows={report.investmentByCategory} tone="bg-rose-500" empty="No investment in this period." />
                </ChartCard>
                <ChartCard title="Where the money came from" text="Earning by source.">
                  <ShareBars rows={report.earningBySource} tone="bg-emerald-500" empty="No earning in this period yet." />
                </ChartCard>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <ChartCard title="Who invested" text="Investment by “Paid by”. Fill it in on each record to see this clearly.">
                  <ShareBars rows={report.investmentByPayer} tone="bg-[#3A5A78]" empty="No investment in this period." />
                </ChartCard>
                <ChartCard title="Renewals coming up" text="Subscriptions to pay again in the next 12 months (hosting, domain …).">
                  {report.renewals.length ? (
                    <ul className="divide-y divide-slate-100">
                      {report.renewals.map((r) => {
                        const soon = r.daysLeft <= 30;
                        return (
                          <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 font-semibold text-[#263D55]">
                                {soon && <FiAlertTriangle aria-hidden="true" className="shrink-0 text-red-600" />}
                                <span className="truncate">{r.title}</span>
                              </p>
                              <p className="text-xs text-slate-500">
                                {dayLabel(r.nextPaymentDate)} · last paid {taka(r.lastAmountBdt)}
                                {r.lastAmountUsd ? ` (${dollars(r.lastAmountUsd)})` : ''}
                              </p>
                            </div>
                            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${r.daysLeft < 0 ? 'bg-slate-100 text-slate-600' : soon ? 'bg-red-50 text-red-700' : r.daysLeft <= 90 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                              {r.daysLeft < 0 ? `${-r.daysLeft} days late` : r.daysLeft === 0 ? 'Today' : `${r.daysLeft} days`}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-500">Nothing to renew in the next 12 months.</p>
                  )}
                </ChartCard>
              </div>

              {report.years.length > 0 && (
                <ChartCard title="Year by year">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left text-sm">
                      <thead className="text-xs uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="py-2 pr-4">Year</th>
                          <th className="py-2 pr-4 text-right">Investment</th>
                          <th className="py-2 pr-4 text-right">Earning</th>
                          <th className="py-2 pr-4 text-right">Net</th>
                          <th className="py-2 text-right">Records</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.years.map((y) => (
                          <tr key={y.year} className="border-t border-slate-100">
                            <td className="py-2.5 pr-4 font-bold text-[#263D55]">{y.year}</td>
                            <td className="py-2.5 pr-4 text-right text-rose-600">{taka(y.investment)}</td>
                            <td className="py-2.5 pr-4 text-right text-emerald-700">{taka(y.earning)}</td>
                            <td className={`py-2.5 pr-4 text-right font-bold ${y.net < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>{taka(y.net)}</td>
                            <td className="py-2.5 text-right text-slate-600">{y.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </ChartCard>
              )}

              {/* Ledger */}
              <ChartCard
                title="Ledger"
                text={`Every record in date order with the running balance.${report.openingBalance ? ` Opening balance: ${taka(report.openingBalance)}.` : ''}`}
              >
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3 py-2.5">Record</th>
                        <th className="px-3 py-2.5 text-right">Money in</th>
                        <th className="px-3 py-2.5 text-right">Money out</th>
                        <th className="px-3 py-2.5 text-right">Balance</th>
                        <th className="px-3 py-2.5 print:hidden">Invoices</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.ledger.map((r) => (
                        <tr key={r.id} className="border-t border-slate-100 align-top">
                          <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{dayLabel(r.date)}</td>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold text-[#263D55]">
                              <span className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${r.kind === 'earning' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                {r.kind === 'earning' ? 'In' : 'Out'}
                              </span>
                              {r.title}
                            </p>
                            {r.category && <p className="text-xs text-slate-500">{r.category}</p>}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-emerald-700">{r.kind === 'earning' ? taka(r.amountBdt) : ''}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-rose-600">
                            {r.kind === 'investment' ? taka(r.amountBdt) : ''}
                            {r.kind === 'investment' && r.amountUsd ? <span className="block text-[11px] font-normal text-slate-500">{dollars(r.amountUsd)}</span> : null}
                          </td>
                          <td className={`whitespace-nowrap px-3 py-2.5 text-right font-bold ${r.balance < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>{taka(r.balance)}</td>
                          <td className="px-3 py-2.5 print:hidden"><InvoiceChips files={r.attachments} compact /></td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t-2 border-slate-200 bg-[#F5F8FB] font-bold text-[#263D55]">
                      <tr>
                        <td className="px-3 py-2.5" colSpan={2}>Total</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-emerald-700">{taka(s.earningBdt)}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-rose-600">{taka(s.investmentBdt)}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right">{taka(report.ledger[report.ledger.length - 1].balance)}</td>
                        <td className="print:hidden" />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </ChartCard>
            </>
          )}
        </>
      )}
    </div>
  );
}

function ShareBars({ rows, tone, empty }: { rows: GroupRow[]; tone: string; empty: string }) {
  if (!rows.length) return <p className="text-sm text-slate-500">{empty}</p>;

  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold text-slate-700">{row.name}</span>
            <span className="shrink-0 font-bold text-[#263D55]">
              {taka(row.amount)} <span className="text-xs font-semibold text-slate-400">· {row.share}%</span>
            </span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(row.share, row.amount > 0 ? 2 : 0)}%` }} />
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {row.count} record{row.count === 1 ? '' : 's'}
            {row.usd ? ` · ${dollars(row.usd)}` : ''}
          </p>
        </li>
      ))}
    </ul>
  );
}
