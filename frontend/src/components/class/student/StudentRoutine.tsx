// frontend/src/components/class/student/StudentRoutine.tsx
//
// Class routine: next class with countdown, then every class by day.

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiClock, FiRefreshCw, FiUser } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { dhakaDayKey, formatClock, formatDayHeading, useServerClock } from '@/lib/class/classTime';
import { getStudentRoutine, type StudentRoutineRow } from '@/lib/class/classRoutineApi';
import { StatusBadge } from '../admin/academic/statusBadges';
import ClassShell from '../shared/ClassShell';
import TeacherLinks, { routineTeachers } from '../shared/TeacherLinks';
import NextClassCard, { JoinButton, pickNextClass } from './NextClassCard';
import { STUDENT_NAV } from './studentNav';

export default function StudentRoutine() {
  const [rows, setRows] = useState<StudentRoutineRow[] | null>(null);
  const [serverNow, setServerNow] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');

  const nowMs = useServerClock(serverNow);

  const load = useCallback(async () => {
    try {
      const data = await getStudentRoutine();

      setRows(data.rows);
      setServerNow(data.serverNow);
      setError('');
    } catch (err) {
      setError(apiError(err, 'Unable to load the routine.'));
    }
  }, []);

  // Refresh every 30 seconds so the class link shows up on time.
  useEffect(() => {
    void load();

    const timer = window.setInterval(() => void load(), 30000);

    return () => window.clearInterval(timer);
  }, [load]);

  const next = rows ? pickNextClass(rows, nowMs) : undefined;

  const groups = useMemo(() => {
    const list = (rows ?? []).filter((row) => {
      const ended = row.join.endsAt ? new Date(row.join.endsAt).getTime() <= nowMs : false;
      const past = ended || row.status !== 'scheduled';

      return tab === 'past' ? past : !past;
    });

    if (tab === 'past') list.reverse();

    const map = new Map<string, StudentRoutineRow[]>();

    for (const row of list) {
      const key = dhakaDayKey(row.startsAt);
      map.set(key, [...(map.get(key) ?? []), row]);
    }

    return Array.from(map.entries());
  }, [rows, tab, nowMs]);

  return (
    <ClassShell nav={STUDENT_NAV}>
      <h1 className="mb-5 font-display text-2xl font-extrabold text-[#263D55]">Class routine</h1>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {!rows && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {rows && (
        <>
          <NextClassCard row={next} nowMs={nowMs} />

          <p className="mt-3 text-xs text-slate-500">All times are Bangladesh time (UTC+6).</p>

          <div className="mb-4 mt-6 flex gap-1">
            {(['upcoming', 'past'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition ${
                  tab === key ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-white'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          {groups.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              {tab === 'upcoming' ? 'No upcoming classes.' : 'No past classes yet.'}
            </div>
          )}

          <div className="space-y-5">
            {groups.map(([day, items]) => (
              <section key={day} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
                <h2 className="border-b border-slate-100 bg-[#F5F8FB] px-5 py-3 text-sm font-bold text-[#263D55]">
                  {formatDayHeading(items[0].startsAt)}
                </h2>

                <ul className="divide-y divide-slate-100">
                  {items.map((row) => (
                    <li key={row.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="font-bold text-slate-900">{row.title}</p>
                          <StatusBadge status={row.status} />
                        </div>
                        <p className="text-xs text-slate-500">{row.courseTitle} · {row.batchCode} · {row.moduleTitle}</p>
                        <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <FiClock aria-hidden="true" /> {formatClock(row.startsAt)}
                            {row.durationMinutes ? ` · ${row.durationMinutes} min` : ''}
                          </span>
                          {row.teachers.length > 0 && (
                            <span className="inline-flex items-center gap-1.5">
                              <FiUser aria-hidden="true" /> <TeacherLinks teachers={routineTeachers(row)} />
                            </span>
                          )}
                        </p>
                      </div>

                      {tab === 'upcoming' && row.status === 'scheduled' && (
                        <div className="text-slate-700">
                          <JoinButton row={row} compact />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </ClassShell>
  );
}