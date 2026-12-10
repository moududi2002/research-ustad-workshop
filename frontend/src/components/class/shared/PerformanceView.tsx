// frontend/src/components/class/shared/PerformanceView.tsx
//
// One student in one batch: grade, percentage, attendance, a chart of every
// marked exam and assignment over time, and the result PDF. Used by the
// student (their own) and by teachers / admins (their students).

'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiDownload } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { downloadResultPdf, type BatchPerformance } from '@/lib/class/classPerformanceApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { Pill } from '../assess/AssessUi';
import PerformanceChart from './PerformanceChart';

const show = (n: number) => String(Math.round(n * 100) / 100);

export default function PerformanceView({
  data,
  staffUserId,
  heading = true,
}: {
  data: BatchPerformance;
  // Set when a teacher / admin looks at a student.
  staffUserId?: string;
  heading?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const { summary, attendance, batch } = data;
  const grade = summary.grade;

  async function pdf() {
    if (busy) return;

    setBusy(true);

    try {
      const who = staffUserId ? `${data.student.studentId ?? data.student.fullName}-` : '';

      await downloadResultPdf(batch.id, `Result-${who}${batch.code}.pdf`, staffUserId);
    } catch (err) {
      toast.error(apiError(err, 'Unable to make the PDF. Please try again in a moment.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4" data-testid="performance-view">
      <div className="flex flex-wrap items-start justify-between gap-3">
        {heading ? (
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#263D55]">{batch.courseTitle || batch.name}</h2>
            <p className="text-xs text-slate-500">{batch.name} · {batch.code}</p>
          </div>
        ) : <span />}

        <button type="button" onClick={() => void pdf()} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60">
          <FiDownload aria-hidden="true" /> {busy ? 'Making PDF...' : 'Result PDF'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-[#263D55] p-4 text-center text-white" data-testid="grade-tile">
          <p className="font-display text-3xl font-extrabold">{grade ? grade.letter : '—'}</p>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F0C9BE]">
            Grade{grade ? ` · GPA ${grade.point.toFixed(2)}` : ''}
          </p>
        </div>
        {[
          ['Percentage', summary.percent === null ? '—' : `${summary.percent}%`],
          ['Marks', `${show(summary.earned)} / ${show(summary.possible)}`],
          ['Attendance', attendance.percent === null ? '—' : `${attendance.percent}%`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-soft">
            <p className="font-display text-2xl font-extrabold text-[#263D55]">{value}</p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      {(data.waitingCount > 0 || data.missingCount > 0) && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
          {data.waitingCount > 0 && <>{data.waitingCount} item(s) are waiting to be marked. </>}
          {data.missingCount > 0 && <>{data.missingCount} item(s) were not handed in. </>}
          The percentage and grade count only marked work.
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
        <h3 className="mb-3 font-display text-base font-extrabold text-[#263D55]">Progress over time</h3>
        <PerformanceChart items={data.timeline} />
      </div>

      {data.timeline.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Work</th>
                <th className="px-4 py-3">Marks</th>
                <th className="px-4 py-3">%</th>
                <th className="px-4 py-3">Class avg</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.timeline.map((item) => {
                const diff = item.classAverage === null ? null : Math.round((item.percent - item.classAverage) * 10) / 10;

                return (
                  <tr key={`${item.kind}-${item.id}`}>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDhaka(item.at)}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-800">{item.title}</span>{' '}
                      <Pill tone={item.kind === 'exam' ? 'upcoming' : 'submitted'}>{item.kind === 'exam' ? 'Exam' : 'Assignment'}</Pill>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{show(item.earned)} / {show(item.total)}</td>
                    <td className="px-4 py-3 font-bold text-[#263D55]">{item.percent}%</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {item.classAverage === null ? '—' : (
                        <>
                          {item.classAverage}%{' '}
                          <span className={diff !== null && diff >= 0 ? 'font-bold text-emerald-700' : 'font-bold text-rose-700'}>
                            ({diff !== null && diff >= 0 ? '+' : ''}{diff})
                          </span>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-slate-400">The class average is shown only when at least 3 students were marked.</p>
    </section>
  );
}