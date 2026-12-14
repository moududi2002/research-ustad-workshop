// frontend/src/components/class/assess/ExamAttemptsModal.tsx
//
// Who took an exam and what they scored.

'use client';

import { useCallback, useEffect, useState } from 'react';
import { FiAlertTriangle, FiEdit3, FiEye, FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { getExamAttempts, type ExamAttempts } from '@/lib/class/classAssessApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { awayText } from '@/lib/class/classPerformanceApi';
import Avatar from '../shared/Avatar';
import { useClassUser } from '../shared/ClassGuard';
import ModalFrame from '../shared/ModalFrame';
import ExamEvaluateModal from './ExamEvaluateModal';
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
  const user = useClassUser();
  const canEvaluate = user.role === 'super_admin' || user.permissions.includes('evaluation.manage');

  const [data, setData] = useState<ExamAttempts | null>(null);
  const [error, setError] = useState('');
  const [evaluating, setEvaluating] = useState<{ userId: string; name: string } | null>(null);

  const load = useCallback(() => {
    getExamAttempts(examId)
      .then(setData)
      .catch((err) => setError(apiError(err, 'Unable to load the results.')));
  }, [examId]);

  useEffect(() => {
    load();
  }, [load]);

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
      // The evaluation window on top handles Escape itself.
      busy={Boolean(evaluating)}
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
          {data.summary.needsReview > 0 && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {data.summary.needsReview} student(s) have written answers waiting for marks.
              {canEvaluate ? ' Press Evaluate to read and mark them.' : ' Someone with the evaluation permission must mark them.'}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
            {stat('Students', data.summary.students)}
            {stat('Submitted', data.summary.submitted)}
            {stat('To review', data.summary.needsReview)}
            {stat('Average', data.summary.average)}
            {stat('Highest', data.summary.highest)}
            {stat('Lowest', data.summary.lowest)}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-3">Student</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Score / {data.exam.totalMarks}</th>
                  <th className="px-3 py-3">Submitted</th>
                  <th className="px-3 py-3">Monitor</th>
                  <th className="px-3 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rows.map((row) => (
                  <tr key={row.userId}>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar userId={row.userId} name={row.fullName} avatar={row.avatar} size={38} />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">{row.fullName}</p>
                          <p className="text-xs text-slate-400">{row.studentId ?? ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <Pill tone={row.state} />
                      {row.autoSubmitted && <span className="mt-1 block text-[11px] text-amber-700">{row.monitorSubmitted ? 'auto (left too often)' : 'auto (time over)'}</span>}
                    </td>
                    <td className="px-3 py-3 font-bold text-slate-800">
                      {row.score === null
                        ? row.provisionalScore !== null
                          ? <span className="text-xs font-semibold text-slate-400">{row.provisionalScore} so far · {row.pendingCount} to mark</span>
                          : '—'
                        : `${row.score} (${row.percent}%)`}
                      {row.passed !== null && <span className="ml-2"><Pill tone={row.passed ? 'passed' : 'failed'}>{row.passed ? 'Pass' : 'Fail'}</Pill></span>}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500">{formatDhaka(row.submittedAt)}</td>
                    <td className="px-3 py-3 text-xs" data-testid="monitor-cell">
                      {!row.monitor ? (
                        <span className="text-slate-300">—</span>
                      ) : (
                        <span className={`inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 ${row.monitor.violations > 0 || row.monitorSubmitted ? 'font-semibold text-amber-700' : 'text-slate-500'}`}>
                          {(row.monitor.violations > 0 || row.monitorSubmitted) && <FiAlertTriangle aria-hidden="true" />}
                          <span>{row.monitor.violations} left</span>
                          {row.monitor.awaySeconds > 0 && <span>{awayText(row.monitor.awaySeconds)} away</span>}
                          {row.monitor.copyPaste > 0 && <span>{row.monitor.copyPaste} copy/paste</span>}
                          {row.monitorSubmitted && <span className="rounded-sm bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold">auto-submitted</span>}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {canEvaluate && (row.state === 'submitted' || row.state === 'needs_review') && (
                        <button type="button" onClick={() => setEvaluating({ userId: row.userId, name: row.fullName })} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${row.state === 'needs_review' ? 'bg-[#3A5A78] text-white hover:bg-[#263D55]' : 'border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                          {row.state === 'needs_review' ? <><FiEdit3 aria-hidden="true" /> Evaluate</> : <><FiEye aria-hidden="true" /> Answers</>}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {evaluating && (
        <ExamEvaluateModal
          examId={examId}
          userId={evaluating.userId}
          name={evaluating.name}
          onClose={() => setEvaluating(null)}
          onSaved={load}
        />
      )}
    </ModalFrame>
  );
}