// frontend/src/components/class/engage/AttendanceManager.tsx
//
// Take attendance class by class, and see the report of the whole batch.
// Used by Admin and Teacher (attendance.manage).

'use client';

import { useCallback, useEffect, useState } from 'react';
import { FiDownload, FiEdit3 } from 'react-icons/fi';

import Avatar from '../shared/Avatar';

import { apiError } from '@/lib/class/classApi';
import {
  ATTENDANCE_LABEL,
  getAttendanceReport,
  getAttendanceSessions,
  type AttendanceReport,
  type AttendanceSessionRow,
  type AttendanceStatus,
} from '@/lib/class/classEngageApi';
import { downloadCsv } from '@/lib/class/csv';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox, PageHeader, Pill, useBatchData } from '../assess/AssessUi';
import AttendanceSheetModal from './AttendanceSheetModal';

// Colours of the shared Pill for each attendance status.
export const ATTENDANCE_TONE: Record<AttendanceStatus, string> = {
  present: 'passed',
  late: 'late',
  absent: 'failed',
  excused: 'upcoming',
};

const SHORT: Record<AttendanceStatus, string> = { present: 'P', late: 'L', absent: 'A', excused: 'E' };

export default function AttendanceManager() {
  const { batches, batchId, setBatchId, data, loading, error, load, noBatches, noBatchText } =
    useBatchData(getAttendanceSessions, 'classes');

  const [tab, setTab] = useState<'take' | 'report'>('take');
  const [sheet, setSheet] = useState<AttendanceSessionRow | null>(null);
  const [report, setReport] = useState<AttendanceReport | null>(null);
  const [reportError, setReportError] = useState('');

  const loadReport = useCallback(async () => {
    if (!batchId) return;

    setReportError('');

    try {
      setReport(await getAttendanceReport(batchId));
    } catch (err) {
      setReportError(apiError(err, 'Unable to load the report.'));
    }
  }, [batchId]);

  useEffect(() => {
    setReport(null);
    if (tab === 'report') void loadReport();
  }, [tab, loadReport]);

  function csv(book: AttendanceReport) {
    downloadCsv(`attendance-${book.batch.code}.csv`, [
      ['Student ID', 'Name', ...book.sessions.map((s) => s.title), 'Attended', 'Counted', 'Percent'],
      ...book.rows.map((row) => [
        row.studentId,
        row.fullName,
        ...row.statuses.map((s) => (s ? ATTENDANCE_LABEL[s] : '')),
        row.attended,
        row.total,
        row.percent,
      ]),
    ]);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        text="Mark who came to each class. Present and Late count as attended."
        batches={batches}
        batchId={batchId}
        onBatch={setBatchId}
        loading={loading}
        onRefresh={() => {
          void load();
          if (tab === 'report') void loadReport();
        }}
      />

      <div role="tablist" className="inline-flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-bold">
        {([['take', 'Take attendance'], ['report', 'Report']] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`rounded-lg px-4 py-2 ${tab === key ? 'bg-white text-[#263D55] shadow-xs' : 'text-slate-500'}`}>
            {label}
          </button>
        ))}
      </div>

      <ErrorBox message={error || reportError} />
      {noBatches && <EmptyBox>{noBatchText}</EmptyBox>}

      {tab === 'take' && data && data.rows.length === 0 && <EmptyBox>This batch has no classes yet.</EmptyBox>}

      {tab === 'take' && data && data.rows.length > 0 && (
        <ul className="space-y-3">
          {data.rows.map((session) => {
            const blocked = session.status === 'cancelled';

            return (
              <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900">{session.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{session.moduleTitle} · {session.startsAt ? formatDhaka(session.startsAt) : 'Time not set'}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    {session.status === 'cancelled' ? (
                      <span className="rounded-full bg-red-50 px-3 py-1 font-bold text-red-700">Cancelled</span>
                    ) : session.taken ? (
                      <>
                        <span className="rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-700">{session.present} present</span>
                        <span className="rounded-full bg-amber-50 px-3 py-1 font-bold text-amber-700">{session.late} late</span>
                        <span className="rounded-full bg-red-50 px-3 py-1 font-bold text-red-700">{session.absent} absent</span>
                        <span className="rounded-full bg-sky-50 px-3 py-1 font-bold text-sky-700">{session.excused} excused</span>
                      </>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-600">Not taken</span>
                    )}
                  </p>
                </div>

                <button type="button" disabled={blocked} onClick={() => setSheet(session)} className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-40 ${session.taken ? 'border border-slate-200 text-slate-700 hover:bg-slate-50' : 'bg-[#3A5A78] text-white hover:bg-[#263D55]'}`}>
                  <FiEdit3 aria-hidden="true" /> {session.taken ? 'Edit' : 'Take attendance'}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {tab === 'report' && report && report.sessions.length === 0 && (
        <EmptyBox>No attendance has been taken yet in this batch.</EmptyBox>
      )}

      {tab === 'report' && report && report.sessions.length > 0 && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button type="button" onClick={() => csv(report)} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55]">
              <FiDownload aria-hidden="true" /> CSV
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="sticky left-0 bg-[#F5F8FB] px-4 py-3">Student</th>
                  {report.sessions.map((session, index) => (
                    <th key={session.id} className="px-3 py-3 text-center" title={session.title}>{index + 1}</th>
                  ))}
                  <th className="px-4 py-3">Attended</th>
                  <th className="px-4 py-3">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.rows.map((row) => (
                  <tr key={row.userId}>
                    <td className="sticky left-0 bg-white px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          userId={row.userId}
                          name={row.fullName}
                          avatar={row.avatar}
                          size={38}
                        />

                        <div className="min-w-0">
                          <p className="whitespace-nowrap font-semibold text-slate-900">
                            {row.fullName}
                          </p>
                          <p className="text-xs text-slate-400">
                            {row.studentId ?? ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    {row.statuses.map((status, index) => (
                      <td key={index} className="px-3 py-3 text-center">
                        {status ? <Pill tone={ATTENDANCE_TONE[status]}>{SHORT[status]}</Pill> : <span className="text-slate-300">—</span>}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-slate-700">{row.attended} / {row.total}</td>
                    <td className={`px-4 py-3 font-bold ${row.percent !== null && row.percent < 70 ? 'text-red-600' : 'text-[#263D55]'}`}>{row.percent === null ? '—' : `${row.percent}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500">P = Present, L = Late, A = Absent, E = Excused. Column numbers are the classes in order: {report.sessions.map((s, i) => `${i + 1}. ${s.title}`).join(' · ')}</p>
        </div>
      )}

      {sheet && (
        <AttendanceSheetModal
          sessionId={sheet.id}
          title={sheet.title}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSheet(null);
            void load();
            if (tab === 'report') void loadReport();
          }}
        />
      )}
    </div>
  );
}