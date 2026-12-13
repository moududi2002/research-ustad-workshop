// frontend/src/components/class/teacher/TeacherHome.tsx

'use client';

import { useCallback, useEffect, useState } from 'react';
import { FiClock, FiExternalLink, FiKey, FiRefreshCw, FiUsers, FiVideo } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { useServerClock } from '@/lib/class/classTime';
import { classApi } from '@/lib/class/classApi';
import type { TeachingBatch } from '@/lib/class/classAcademicApi';
import { StatusBadge } from '../admin/academic/statusBadges';
import Countdown from '../shared/Countdown';
import { useClassUser } from '../shared/ClassGuard';
import ClassShell from '../shared/ClassShell';
import JoinClassButton from '../shared/JoinClassButton';
import { teacherNav } from './teacherNav';

type TeachingClass = TeachingBatch['classes'][number] & {
  // The link itself is asked for only when "Start / join class" is pressed.
  hasMeetingLink: boolean;
  meetingPasscode: string | null;
};

interface TeachingRow extends Omit<TeachingBatch, 'classes'> {
  classes: TeachingClass[];
}

const DEFAULT_MINUTES = 90;

export default function TeacherHome() {
  const user = useClassUser();
  const [rows, setRows] = useState<TeachingRow[] | null>(null);
  const [serverNow, setServerNow] = useState<string | null>(null);
  const [error, setError] = useState('');
  const nowMs = useServerClock(serverNow);

  const load = useCallback(async () => {
    try {
      const { data } = await classApi.get<{ rows: TeachingRow[]; serverNow: string }>('/learn/teaching');

      setRows(data.rows);
      setServerNow(data.serverNow);
    } catch (err) {
      setError(apiError(err, 'Unable to load your classes.'));
    }
  }, []);

  useEffect(() => {
    void load();

    const timer = window.setInterval(() => void load(), 60000);

    return () => window.clearInterval(timer);
  }, [load]);

  // First scheduled class of mine that has not ended.
  const next = (rows ?? [])
    .flatMap((row) => row.classes.map((item) => ({ ...item, batchCode: row.batch.code })))
    .filter(
      (item) =>
        item.status === 'scheduled' &&
        item.startsAt &&
        new Date(item.startsAt).getTime() + (item.durationMinutes ?? DEFAULT_MINUTES) * 60000 > nowMs,
    )
    .sort((a, b) => new Date(a.startsAt!).getTime() - new Date(b.startsAt!).getTime())[0];

  const started = next?.startsAt ? new Date(next.startsAt).getTime() <= nowMs : false;

  return (
    <ClassShell nav={teacherNav(user.permissions)}>
      <section className="rounded-2xl bg-[#263D55] p-7 text-white shadow-card sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
          Teacher Dashboard
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
          Welcome, {user.fullName}
        </h1>
      </section>

      {next && (
        <section className="mt-6 rounded-2xl bg-white p-6 shadow-soft ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B07468]">
            {started ? 'Class is live' : 'Your next class'}
          </p>
          <h2 className="mt-1 font-display text-xl font-extrabold text-[#263D55]">{next.title}</h2>
          <p className="text-sm text-slate-500">{next.batchCode} · {next.moduleTitle}</p>
          <p className="mt-2 inline-flex items-center gap-2 text-sm text-slate-600">
            <FiClock aria-hidden="true" /> {formatDhaka(next.startsAt)}
          </p>

          {!started && next.startsAt && (
            <div className="mt-4"><Countdown targetIso={next.startsAt} nowMs={nowMs} tone="light" /></div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4">
            {next.hasMeetingLink ? (
              <JoinClassButton
                sessionId={next.id}
                className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55]"
              >
                <FiVideo aria-hidden="true" /> Start / join class <FiExternalLink aria-hidden="true" />
              </JoinClassButton>
            ) : (
              <p className="text-xs text-slate-500">The class link has not been added yet. Please ask the admin.</p>
            )}
            {next.meetingPasscode && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <FiKey aria-hidden="true" /> Passcode: {next.meetingPasscode}
              </span>
            )}
          </div>
        </section>
      )}

      <h2 className="mb-4 mt-8 font-display text-xl font-extrabold text-[#263D55]">My classes</h2>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {!rows && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {rows && rows.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm leading-6 text-slate-500">
          No batch or class is assigned to you yet.
        </div>
      )}

      <div className="space-y-5">
        {rows?.map((row) => (
          <section key={row.batch.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-[#F5F8FB] p-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#B07468]">{row.course.title}</p>
                <h3 className="font-display text-lg font-extrabold text-[#263D55]">
                  {row.batch.name} <span className="text-sm text-[#3A5A78]">· {row.batch.code}</span>
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <FiUsers aria-hidden="true" /> {row.studentCount} students
                </span>
                <StatusBadge status={row.batch.status} />
              </div>
            </div>

            {row.classes.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No class of this batch is assigned to you yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {row.classes.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 p-5">
                    <div>
                      <p className="font-bold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.moduleTitle}</p>
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <FiClock aria-hidden="true" />
                        {formatDhaka(item.startsAt)}{item.durationMinutes ? ` · ${item.durationMinutes} min` : ''}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </ClassShell>
  );
}