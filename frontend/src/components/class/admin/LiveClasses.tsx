// frontend/src/components/class/admin/LiveClasses.tsx
//
// Live classes for Admin / Super Admin: every class that has a time, with the
// same "Start / join class" button teachers have. The page never holds the
// link; it is asked from the server only when the button is pressed.

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiClock, FiExternalLink, FiKey, FiRefreshCw, FiVideo } from 'react-icons/fi';

import { apiError, classApi } from '@/lib/class/classApi';
import type { AvatarInfo } from '@/lib/class/classProfileApi';
import { useServerClock } from '@/lib/class/classTime';
import { formatDhaka } from '@/lib/class/dhakaTime';
import Avatar from '../shared/Avatar';
import Countdown from '../shared/Countdown';
import JoinClassButton from '../shared/JoinClassButton';
import { StatusBadge } from './academic/statusBadges';

interface LiveClassRow {
  id: string;
  title: string;
  moduleTitle: string;
  startsAt: string | null;
  durationMinutes: number | null;
  status: 'scheduled' | 'completed' | 'cancelled';
  hasMeetingLink: boolean;
  meetingPasscode: string | null;
  batch: { id: string; code: string; name: string; status: string };
  courseTitle: string;
  teachers: { id: string; fullName: string; avatar: AvatarInfo }[];
}

const DEFAULT_MINUTES = 90;

const endOf = (row: LiveClassRow) =>
  new Date(row.startsAt!).getTime() + (row.durationMinutes ?? DEFAULT_MINUTES) * 60000;

export default function LiveClasses() {
  const [rows, setRows] = useState<LiveClassRow[] | null>(null);
  const [serverNow, setServerNow] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [batchId, setBatchId] = useState('all');
  const [view, setView] = useState<'upcoming' | 'past'>('upcoming');
  const nowMs = useServerClock(serverNow);

  const load = useCallback(async () => {
    try {
      const { data } = await classApi.get<{ rows: LiveClassRow[]; serverNow: string }>(
        '/learn/live-classes',
      );
      setRows(data.rows);
      setServerNow(data.serverNow);
      setError('');
    } catch (err) {
      setError(apiError(err, 'Unable to load the classes.'));
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    return () => window.clearInterval(timer);
  }, [load]);

  const batches = useMemo(() => {
    const seen = new Map<string, LiveClassRow['batch']>();
    (rows ?? []).forEach((row) => seen.set(row.batch.id, row.batch));
    return Array.from(seen.values());
  }, [rows]);

  const inBatch = (rows ?? []).filter((row) => batchId === 'all' || row.batch.id === batchId);

  const upcoming = inBatch.filter((row) => row.status === 'scheduled' && endOf(row) > nowMs);
  const past = inBatch
    .filter((row) => !(row.status === 'scheduled' && endOf(row) > nowMs))
    .reverse();

  const live = upcoming.filter((row) => new Date(row.startsAt!).getTime() <= nowMs);
  const next = upcoming.find((row) => new Date(row.startsAt!).getTime() > nowMs);
  const list = view === 'upcoming' ? upcoming : past;

  return (
    <div>
      <section className="rounded-2xl bg-[#263D55] p-7 text-white shadow-card sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">Live classes</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Start or join a class</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75">
          The Zoom / Meet links set in the Routine. Press the button and the class opens in a new tab.
        </p>
      </section>

      {error && (
        <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {!rows && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {rows && (
        <>
          {(live.length > 0 || next) && (
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              {live.map((row) => (
                <Highlight key={row.id} row={row} label="Class is live" nowMs={nowMs} live />
              ))}
              {next && <Highlight row={next} label="Next class" nowMs={nowMs} />}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-sm font-semibold">
              {(['upcoming', 'past'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setView(key)}
                  className={`rounded-lg px-4 py-1.5 ${
                    view === key ? 'bg-white text-[#263D55] shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {key === 'upcoming' ? `Upcoming (${upcoming.length})` : `Past (${past.length})`}
                </button>
              ))}
            </div>

            {batches.length > 1 && (
              <select
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                aria-label="Batch"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="all">All batches</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.code} · {batch.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {list.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm leading-6 text-slate-500">
              {view === 'upcoming'
                ? 'No upcoming class. Set class times and links in the Routine.'
                : 'No past class yet.'}
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
              {list.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[#B07468]">
                      {row.batch.code} · {row.courseTitle}
                    </p>
                    <p className="mt-0.5 font-bold text-slate-900">{row.title}</p>
                    <p className="text-xs text-slate-500">{row.moduleTitle}</p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <FiClock aria-hidden="true" />
                      {formatDhaka(row.startsAt)}
                      {row.durationMinutes ? ` · ${row.durationMinutes} min` : ''}
                    </p>
                    <Teachers teachers={row.teachers} />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <StatusBadge status={row.status} />
                    <JoinOrNote row={row} compact />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function Highlight({
  row,
  label,
  nowMs,
  live = false,
}: {
  row: LiveClassRow;
  label: string;
  nowMs: number;
  live?: boolean;
}) {
  return (
    <section
      className={`rounded-2xl bg-white p-6 shadow-soft ring-1 ${live ? 'ring-emerald-300' : 'ring-slate-200'}`}
    >
      <p
        className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] ${
          live ? 'text-emerald-600' : 'text-[#B07468]'
        }`}
      >
        {live && <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" />}
        {label}
      </p>
      <h2 className="mt-1 font-display text-xl font-extrabold text-[#263D55]">{row.title}</h2>
      <p className="text-sm text-slate-500">
        {row.batch.code} · {row.moduleTitle}
      </p>
      <p className="mt-2 inline-flex items-center gap-2 text-sm text-slate-600">
        <FiClock aria-hidden="true" /> {formatDhaka(row.startsAt)}
      </p>
      <Teachers teachers={row.teachers} />

      {!live && row.startsAt && (
        <div className="mt-4">
          <Countdown targetIso={row.startsAt} nowMs={nowMs} tone="light" />
        </div>
      )}

      <div className="mt-4">
        <JoinOrNote row={row} />
      </div>
    </section>
  );
}

function JoinOrNote({ row, compact = false }: { row: LiveClassRow; compact?: boolean }) {
  if (row.status === 'cancelled') return null;

  if (!row.hasMeetingLink) {
    return <p className="text-xs text-slate-500">No link yet. Add it in the Routine.</p>;
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {row.meetingPasscode && (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <FiKey aria-hidden="true" /> Passcode: {row.meetingPasscode}
        </span>
      )}
      <JoinClassButton
        sessionId={row.id}
        className={`inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] font-bold text-white hover:bg-[#263D55] ${
          compact ? 'px-4 py-2 text-xs' : 'px-5 py-3 text-sm'
        }`}
      >
        <FiVideo aria-hidden="true" /> Start / join class <FiExternalLink aria-hidden="true" />
      </JoinClassButton>
    </div>
  );
}

function Teachers({ teachers }: { teachers: LiveClassRow['teachers'] }) {
  if (!teachers.length) return null;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {teachers.map((t) => (
        <span key={t.id} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <Avatar userId={t.id} name={t.fullName} avatar={t.avatar ?? undefined} size={22} />
          {t.fullName}
        </span>
      ))}
    </div>
  );
}
