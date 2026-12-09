// frontend/src/components/class/assess/ExamAttemptsModal.tsx
//
// Who took an exam and what they scored.

'use client';

import { useEffect, useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { getExamAttempts, type ExamAttempts } from '@/lib/class/classAssessApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import ModalFrame from '../shared/ModalFrame';
import { ErrorBox, Pill } from './AssessUi';

export default function ExamAttemptsModal({
  examId,
  title,
  onClose,
}: {
  examId: string;
  title: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<ExamAttempts | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getExamAttempts(examId)
      .then(setData)
      .catch((err) => setError(apiError(err, 'Unable to load the results.')));
  }, [examId]);

  const stat = (label: string, value: string | number | null) => (
    <div className="rounded-xl bg-[#F5F8FB] p-3 text-center">
      <p className="font-display text-xl font-extrabold text-[#263D55]">{value ?? '—'}</p>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
    </div>
  );

  return (
    <ModalFrame
      eyebrow="Exam results"
      title={title}
      wide
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
          Close
        </button>
      }
    >
      <ErrorBox message={error} />

      {!data && !error && (
        <div className="flex h-24 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {stat('Students', data.summary.students)}
            {stat('Submitted', data.summary.submitted)}
            {stat('Average', data.summary.average)}
            {stat('Highest', data.summary.highest)}
            {stat('Lowest', data.summary.lowest)}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Score / {data.exam.totalMarks}</th>
                  <th className="px-4 py-3">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rows.map((row) => (
                  <tr key={row.userId}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{row.fullName}</p>
                      <p className="text-xs text-slate-400">{row.studentId ?? ''}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Pill tone={row.state} />
                      {row.autoSubmitted && <span className="ml-2 text-[11px] text-amber-700">auto (time over)</span>}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800">
                      {row.score === null ? '—' : `${row.score} (${row.percent}%)`}
                      {row.passed !== null && <span className="ml-2"><Pill tone={row.passed ? 'passed' : 'failed'}>{row.passed ? 'Pass' : 'Fail'}</Pill></span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDhaka(row.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </ModalFrame>
  );
}