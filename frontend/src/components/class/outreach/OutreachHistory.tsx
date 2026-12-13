// frontend/src/components/class/outreach/OutreachHistory.tsx
//
// Every message sent or scheduled, with live progress. Opening one shows each
// person's status, and lets you retry the failed ones, stop the waiting ones,
// download the list or use the message again. ?id=<campaign> opens one.

'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiDownload, FiEdit3, FiRefreshCw, FiRotateCw, FiSearch, FiSlash } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  cancelOutreachCampaign,
  getOutreachCampaign,
  listOutreachCampaigns,
  retryOutreachCampaign,
  type OutreachCampaign,
  type OutreachCampaignDetail,
} from '@/lib/class/classOutreachApi';
import { downloadCsv } from '@/lib/class/csv';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import { Stat } from '../reports/ReportCharts';
import ModalFrame from '../shared/ModalFrame';
import { EmailPreview, SmsPreview } from './MessagePreview';
import { ChannelBadge, OutreachHeader, ProgressBar, StatusPill, plural, readable, snippet, when } from './outreachUi';

type ListData = Awaited<ReturnType<typeof listOutreachCampaigns>>;

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'email', label: 'Email' },
  { key: 'sms', label: 'SMS' },
];

function Detail({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const [data, setData] = useState<OutreachCampaignDetail | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'people' | 'message'>('people');

  const load = useCallback(async () => {
    try {
      setData(await getOutreachCampaign(id));
      setError('');
    } catch (e) {
      setError(apiError(e, 'Could not open this message.'));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // Live while something is still waiting.
  useEffect(() => {
    if (!data || data.pending === 0) return;
    const t = window.setInterval(() => void load(), 4000);
    return () => window.clearInterval(t);
  }, [data, load]);

  const rows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.deliveries.filter(
      (r) =>
        (!filter || (filter === 'waiting' ? r.status === 'queued' || r.status === 'sending' : r.status === filter)) &&
        (!q || [r.name, r.to, r.studentId, r.registrationId].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [data, filter, search]);

  async function act(kind: 'retry' | 'cancel') {
    setBusy(true);
    try {
      setData(kind === 'retry' ? await retryOutreachCampaign(id) : await cancelOutreachCampaign(id));
      toast.success(kind === 'retry' ? 'The failed ones are sent again.' : 'Stopped. Nobody else will get it.');
      onChanged();
    } catch (e) {
      toast.error(apiError(e, 'Could not do that.'));
    } finally {
      setBusy(false);
    }
  }

  function csv() {
    if (!data) return;
    downloadCsv(`research-ustad-${data.channel}-${data.createdAt.slice(0, 10)}.csv`, [
      ['Name', 'Student ID', 'Registration ID', 'University', data.channel === 'email' ? 'Email' : 'Phone', 'Status', 'Sent at', 'Error'],
      ...data.deliveries.map((r) => [r.name + (r.isCopy ? ' (your copy)' : ''), r.studentId, r.registrationId, r.university, r.to, r.status, r.sentAt ?? '', r.error ?? '']),
    ]);
  }

  const count = (status: string) => data?.deliveries.filter((r) => (status === 'waiting' ? r.status === 'queued' || r.status === 'sending' : r.status === status)).length ?? 0;

  return (
    <ModalFrame
      wide
      eyebrow={data ? `${data.channel === 'email' ? 'Email' : 'SMS'} · ${when(data.createdAt)}` : 'Message'}
      title={data ? (data.channel === 'email' ? readable(data.subject) : snippet(data.body, 70)) : 'Loading…'}
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Link href={`/class/admin/outreach/compose?from=${id}`} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
            <FiEdit3 aria-hidden="true" /> Use again
          </Link>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={csv} disabled={!data} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
              <FiDownload aria-hidden="true" /> CSV
            </button>
            {data && data.pending > 0 && (
              <button type="button" onClick={() => void act('cancel')} disabled={busy} className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50">
                <FiSlash aria-hidden="true" /> Stop the waiting
              </button>
            )}
            {data && data.failed > 0 && (
              <button type="button" onClick={() => void act('retry')} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1d3045]">
                <FiRotateCw aria-hidden="true" /> Retry {data.failed} failed
              </button>
            )}
          </div>
        </div>
      }
    >
      {error ? (
        <ErrorBox message={error} />
      ) : !data ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
      ) : (
        <div className="space-y-5">
          <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusPill status={data.status} />
              <p className="text-xs text-slate-500">
                {data.status === 'scheduled' ? `Sends ${when(data.sendAt)}` : data.finishedAt ? `Finished ${when(data.finishedAt)}` : `Started ${when(data.sendAt)}`} · by {data.createdByName}
              </p>
            </div>
            <ProgressBar c={data} />
            <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
              {[
                ['Sent', data.sent, 'text-emerald-700'],
                ['Waiting', data.pending, 'text-sky-700'],
                ['Failed', data.failed, 'text-red-600'],
                ['Skipped', data.skipped, 'text-amber-700'],
                ['Stopped', data.cancelled, 'text-slate-500'],
              ].map(([label, n, color]) => (
                <div key={label as string} className="rounded-xl bg-[#F5F8FB] p-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
                  <p className={`font-display text-xl font-extrabold ${color}`}>{n}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">To: {data.audienceLabel}</p>
          </div>

          <div className="flex rounded-xl border border-slate-200 bg-[#F5F8FB] p-1 text-sm font-bold">
            <button type="button" onClick={() => setTab('people')} className={`flex-1 rounded-lg px-3 py-2 ${tab === 'people' ? 'bg-white text-[#263D55] shadow-sm' : 'text-slate-500'}`}>
              People ({data.deliveries.length})
            </button>
            <button type="button" onClick={() => setTab('message')} className={`flex-1 rounded-lg px-3 py-2 ${tab === 'message' ? 'bg-white text-[#263D55] shadow-sm' : 'text-slate-500'}`}>
              Message
            </button>
          </div>

          {tab === 'message' ? (
            data.channel === 'email' ? (
              <EmailPreview message={{ channel: 'email', subject: data.subject ?? '', preheader: data.preheader ?? '', body: data.body, cta: data.cta }} height={460} />
            ) : (
              <SmsPreview body={data.body} people={data.total} />
            )
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {[
                  ['', 'All', data.deliveries.length],
                  ['sent', 'Sent', count('sent')],
                  ['waiting', 'Waiting', count('waiting')],
                  ['failed', 'Failed', count('failed')],
                  ['skipped', 'Skipped', count('skipped')],
                  ['cancelled', 'Stopped', count('cancelled')],
                ]
                  .filter(([key, , n]) => key === '' || (n as number) > 0)
                  .map(([key, label, n]) => (
                    <button
                      key={key as string}
                      type="button"
                      onClick={() => setFilter(key as string)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${filter === key ? 'bg-[#263D55] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    >
                      {label} · {n}
                    </button>
                  ))}
                <div className="relative ml-auto min-w-[12rem]">
                  <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" aria-label="Search people" className="w-full rounded-full border border-slate-200 py-1.5 pl-9 pr-3 text-xs outline-hidden focus:border-[#3A5A78]" />
                </div>
              </div>
              <ul className="max-h-[22rem] divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200">
                {rows.slice(0, 500).map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {r.name || r.to || '—'} {r.isCopy && <span className="text-xs font-bold text-violet-600">(your copy)</span>}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {r.to || 'no address'}
                        {r.studentId && <span className="ml-2 font-mono">{r.studentId}</span>}
                      </p>
                      {r.error && r.status !== 'cancelled' && <p className="truncate text-xs text-red-600">{r.error}</p>}
                    </div>
                    <StatusPill status={r.status === 'cancelled' ? 'cancelled' : r.status} />
                  </li>
                ))}
                {!rows.length && <li className="p-6 text-center text-sm text-slate-500">Nobody here.</li>}
              </ul>
              {rows.length > 500 && <p className="text-xs text-slate-500">Showing 500 of {rows.length}. Download the CSV for everyone.</p>}
            </>
          )}
        </div>
      )}
    </ModalFrame>
  );
}

export default function OutreachHistory() {
  const params = useSearchParams();
  const router = useRouter();
  const openId = params.get('id');

  const [channel, setChannel] = useState('');
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearch(searchText.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchText]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await listOutreachCampaigns({ channel, search, page }));
      setError('');
    } catch (e) {
      setError(apiError(e, 'Could not load the messages.'));
    } finally {
      setLoading(false);
    }
  }, [channel, search, page]);

  useEffect(() => {
    void load();
  }, [load]);

  // Refresh the list while something is sending.
  useEffect(() => {
    if (!data?.rows.some((r) => r.pending > 0)) return;
    const t = window.setInterval(() => void load(), 6000);
    return () => window.clearInterval(t);
  }, [data, load]);

  const open = (id: string | null) => router.replace(id ? `/class/admin/outreach/history?id=${id}` : '/class/admin/outreach/history', { scroll: false });

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <OutreachHeader
        title="Sent & scheduled"
        text="Every email and SMS, who got it and who did not. Open one to retry the failed, stop the waiting, or send it again."
        actions={
          <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
        }
      />

      {data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Emails delivered" value={data.stats.email.sent.toLocaleString('en-IN')} hint={plural(data.stats.email.campaigns, 'message')} />
          <Stat label="SMS delivered" value={data.stats.sms.sent.toLocaleString('en-IN')} hint={plural(data.stats.sms.campaigns, 'message')} />
          <Stat label="Failed" value={(data.stats.email.failed + data.stats.sms.failed).toLocaleString('en-IN')} tone={data.stats.email.failed + data.stats.sms.failed ? 'warn' : 'normal'} hint="Can be retried" />
          <Stat label="Messages" value={(data.stats.email.campaigns + data.stats.sms.campaigns).toLocaleString('en-IN')} hint="All time" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-sm font-bold">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => {
                setChannel(f.key);
                setPage(1);
              }}
              className={`rounded-lg px-4 py-2 ${channel === f.key ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative min-w-[14rem] flex-1">
          <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search subject, text, list or sender" aria-label="Search messages" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-hidden focus:border-[#3A5A78]" />
        </div>
        <Link href="/class/admin/outreach/compose" className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d3045]">
          <FiEdit3 aria-hidden="true" /> New message
        </Link>
      </div>

      {error ? (
        <ErrorBox message={error} />
      ) : !data ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
      ) : !data.rows.length ? (
        <EmptyBox>{search || channel ? 'No message matches.' : 'Nothing sent yet. Your emails and SMS will be listed here.'}</EmptyBox>
      ) : (
        <ul className="space-y-3">
          {data.rows.map((c: OutreachCampaign) => (
            <li key={c.id}>
              <button type="button" onClick={() => open(c.id)} className="group flex w-full flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-soft transition hover:border-[#3A5A78] sm:flex-row sm:items-center">
                <ChannelBadge channel={c.channel} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-slate-900 group-hover:text-[#263D55]">{c.channel === 'email' ? readable(c.subject) : snippet(c.body, 90)}</p>
                  <p className="truncate text-xs text-slate-500">
                    {c.audienceLabel} · {c.createdByName} · {when(c.status === 'scheduled' ? c.sendAt : c.createdAt)}
                  </p>
                </div>
                <div className="w-full sm:w-56">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <StatusPill status={c.status} />
                    <span className="text-xs font-bold text-slate-600">
                      {c.sent}/{c.total - c.skipped}
                      {c.failed > 0 && <span className="text-red-600"> · {c.failed} failed</span>}
                    </span>
                  </div>
                  <ProgressBar c={c} />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {data && pages > 1 && (
        <div className="flex items-center justify-between text-sm font-semibold text-slate-500">
          <span>
            Page {page} of {pages}
          </span>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">
              Previous
            </button>
            <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">
              Next
            </button>
          </div>
        </div>
      )}

      {openId && <Detail id={openId} onClose={() => open(null)} onChanged={() => void load()} />}
    </div>
  );
}

