// frontend/src/components/class/student/StudentAttendancePage.tsx
//
// A student's own attendance in one batch.

'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FiArrowLeft, FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { ATTENDANCE_LABEL, getMyAttendance, type MyAttendance } from '@/lib/class/classEngageApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox, Pill } from '../assess/AssessUi';
import { ATTENDANCE_TONE } from '../engage/AttendanceManager';
import ClassShell from '../shared/ClassShell';
import { STUDENT_NAV } from './studentNav';
import useNamedCourseUrl from './useNamedCourseUrl';

export default function StudentAttendancePage() {
  const params = useParams<{ batchId: string }>();
  useNamedCourseUrl();
  const [data, setData] = useState<MyAttendance | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyAttendance(params.batchId)
      .then(setData)
      .catch((err) => setError(apiError(err, 'Unable to load your attendance.')));
  }, [params.batchId]);

  const low = data?.summary.percent !== null && data?.summary.percent !== undefined && data.summary.percent < 70;

  return (
    <ClassShell nav={STUDENT_NAV}>
      <Link href={`/class/student/courses/${params.batchId}`} className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
        <FiArrowLeft aria-hidden="true" /> Course
      </Link>

      <h1 className="mb-5 font-display text-2xl font-extrabold text-[#263D55]">My attendance</h1>

      <ErrorBox message={error} />

      {!data && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <section className="grid gap-3 sm:grid-cols-5">
            {[
              ['Attendance', data.summary.percent === null ? '—' : `${data.summary.percent}%`],
              ['Present', data.summary.present],
              ['Late', data.summary.late],
              ['Absent', data.summary.absent],
              ['Excused', data.summary.excused],
            ].map(([label, value]) => (
              <div key={label} className={`rounded-2xl border bg-white p-5 text-center shadow-soft ${label === 'Attendance' && low ? 'border-red-200' : 'border-slate-200'}`}>
                <p className={`font-display text-2xl font-extrabold ${label === 'Attendance' && low ? 'text-red-600' : 'text-[#263D55]'}`}>{value}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
              </div>
            ))}
          </section>

          {low && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Your attendance is below 70%. Please try to join the next classes.
            </p>
          )}

          <p className="text-xs text-slate-500">Present and Late count as attended. Excused classes are left out of the percentage.</p>

          {data.rows.length === 0 ? (
            <EmptyBox>Attendance has not been taken yet.</EmptyBox>
          ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
              {data.rows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
                  <div>
                    <p className="font-semibold text-slate-900">{row.title}</p>
                    <p className="text-xs text-slate-500">{formatDhaka(row.startsAt)}</p>
                  </div>
                  {row.status ? (
                    <Pill tone={ATTENDANCE_TONE[row.status]}>{ATTENDANCE_LABEL[row.status]}</Pill>
                  ) : (
                    <span className="text-xs text-slate-400">Not recorded</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </ClassShell>
  );
}