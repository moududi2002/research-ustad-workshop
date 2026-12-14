// frontend/src/components/class/assess/ExamEvaluateModal.tsx
//
// A teacher reads one student's answers and gives marks to the written
// ones. Automatic marks can be changed too. When every written answer has a
// mark, the result is final and the student is told.

'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiRefreshCw, FiX } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  getAttemptDetail,
  gradeAttempt,
  QUESTION_TYPE_LABEL,
  type AttemptDetail,
  type AttemptQuestion,
} from '@/lib/class/classAssessApi';
import { formatBytes } from '@/lib/class/classFilesApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import Avatar from '../shared/Avatar';
import ClassFileImage from '../shared/ClassFileImage';
import FileDownloadButton from '../shared/FileDownloadButton';
import ModalFrame, { inputClass } from '../shared/ModalFrame';
import MonitorLogPanel from './MonitorLogPanel';
import { ErrorBox } from './AssessUi';

const isLink = (value: string) => /^https?:\/\//i.test(value.trim());
const show = (n: number) => String(Math.round(n * 100) / 100);

function Answer({ q }: { q: AttemptQuestion }) {
  if (q.answer === null) return <p className="mt-2 text-xs text-slate-400">Not answered.</p>;

  if (['single', 'multiple', 'truefalse'].includes(q.type)) {
    const mine = new Set(Array.isArray(q.answer) ? q.answer : [q.answer as number]);
    const right = new Set(q.type === 'multiple' ? q.correctIndexes : [q.correctIndex]);
    const options = q.type === 'truefalse' ? ['True', 'False'] : q.options;

    return (
      <ul className="mt-2 space-y-1.5">
        {options.map((option, index) => (
          <li key={index} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${right.has(index) ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : mine.has(index) ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-200 text-slate-500'}`}>
            {right.has(index) ? <FiCheck aria-hidden="true" /> : mine.has(index) ? <FiX aria-hidden="true" /> : <span className="w-4" />}
            {option}
            {mine.has(index) && <span className="ml-auto text-xs font-bold">Student&apos;s pick</span>}
          </li>
        ))}
      </ul>
    );
  }

  const text = String(q.answer);

  if (q.type === 'file' && q.answerFile) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-800">{q.answerFile.name}</span>
          <span className="block text-xs text-slate-500">{formatBytes(q.answerFile.size)}</span>
        </span>
        <FileDownloadButton file={q.answerFile} />
      </div>
    );
  }

  if (q.type === 'file' && isLink(text)) {
    return (
      <a href={text} target="_blank" rel="noopener noreferrer" className="mt-2 block break-all rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#3A5A78] underline">
        {text}
      </a>
    );
  }

  return (
    <pre className={`mt-2 max-h-80 overflow-auto whitespace-pre-wrap wrap-break-word rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 ${q.type === 'code' ? 'font-mono text-[13px]' : 'font-sans'}`}>
      {text}
    </pre>
  );
}

interface Draft {
  marks: string;
  feedback: string;
}

export default function ExamEvaluateModal({
  examId,
  userId,
  name,
  onClose,
  onSaved,
}: {
  examId: string;
  userId: string;
  name: string;
  onClose: () => void;
  // Called after a save, so the list behind can refresh.
  onSaved: () => void;
}) {
  const [detail, setDetail] = useState<AttemptDetail | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [initial, setInitial] = useState<Record<string, Draft>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function adopt(data: AttemptDetail) {
    const next: Record<string, Draft> = {};

    for (const q of data.questions) {
      next[q.id] = {
        marks: q.earned === null ? '' : show(Math.max(0, q.earned)),
        feedback: q.feedback,
      };
    }

    setDetail(data);
    setDrafts(next);
    setInitial(next);
  }

  useEffect(() => {
    getAttemptDetail(examId, userId)
      .then(adopt)
      .catch((err) => setError(apiError(err, 'Unable to load the answers.')));
  }, [examId, userId]);

  const patch = (id: string, change: Partial<Draft>) =>
    setDrafts((rows) => ({ ...rows, [id]: { ...rows[id], ...change } }));

  async function save() {
    if (!detail || saving) return;

    const grades: { questionId: string; marks: number; feedback?: string }[] = [];

    for (let i = 0; i < detail.questions.length; i += 1) {
      const q = detail.questions[i];
      const draft = drafts[q.id];
      const before = initial[q.id];

      if (draft.marks === before.marks && draft.feedback === before.feedback) continue;

      if (draft.marks.trim() === '') {
        setError(`Question ${i + 1}: enter the marks (0 to ${q.marks}).`);
        return;
      }

      const marks = Number(draft.marks);

      if (!Number.isFinite(marks) || marks < 0 || marks > q.marks || Math.round(marks * 100) / 100 !== marks) {
        setError(`Question ${i + 1}: marks must be between 0 and ${q.marks} (up to 2 decimals).`);
        return;
      }

      grades.push({ questionId: q.id, marks, ...(draft.feedback.trim() ? { feedback: draft.feedback.trim() } : {}) });
    }

    if (!grades.length) {
      setError('Nothing to save yet. Enter marks for the written answers.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const fresh = await gradeAttempt(examId, userId, grades);

      adopt(fresh);
      toast.success(fresh.evaluation === 'done' ? 'Marks saved. The result is final.' : 'Marks saved.');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the marks.'));
    } finally {
      setSaving(false);
    }
  }

  const waiting = detail?.questions.filter((q) => q.needsGrading && (drafts[q.id]?.marks ?? '') === '').length ?? 0;

  return (
    <ModalFrame
      eyebrow="Evaluate answers"
      title={name}
      wide
      onClose={onClose}
      busy={saving}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
            Close
          </button>
          <button type="button" onClick={() => void save()} disabled={saving || !detail} className="rounded-xl bg-[#3A5A78] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60">
            {saving ? 'Saving...' : 'Save marks'}
          </button>
        </>
      }
    >
      <ErrorBox message={error} />

      {!detail && !error && (
        <div className="flex h-24 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {detail && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F5F8FB] p-4 text-sm">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar userId={detail.student.userId} name={detail.student.fullName} avatar={detail.student.avatar} size={44} />
              <div className="min-w-0">
                <p className="font-bold text-[#263D55]">{detail.exam.title}</p>
                <p className="text-xs text-slate-500">
                  {detail.student.studentId ?? ''} · submitted {formatDhaka(detail.submittedAt)}
                  {detail.autoSubmitted ? ' (time over)' : ''}
                </p>
              </div>
            </div>
            <p className="text-right">
              <span className="font-display text-2xl font-extrabold text-[#263D55]">{show(detail.score)}</span>
              <span className="text-sm text-slate-400"> / {detail.exam.totalMarks}</span>
              <span className={`block text-xs font-bold ${detail.evaluation === 'pending' ? 'text-amber-700' : 'text-emerald-700'}`}>
                {detail.evaluation === 'pending' ? `${detail.pendingCount} answer(s) waiting for marks` : 'All marked — result is final'}
              </span>
            </p>
          </div>

          <MonitorLogPanel monitor={detail.monitor} closedByMonitor={detail.monitorSubmitted} />

          <ol className="space-y-4">
            {detail.questions.map((q, index) => {
              const draft = drafts[q.id];

              return (
                <li key={q.id} className={`rounded-2xl border p-4 ${q.needsGrading && draft.marks === '' ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200 bg-white'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="whitespace-pre-line text-sm font-semibold text-slate-900"><span className="mr-2 text-slate-400">{index + 1}.</span>{q.text}</p>
                      <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {QUESTION_TYPE_LABEL[q.type]}{q.language ? ` · ${q.language}` : ''} · {q.marks} mark{q.marks > 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>

                  {q.imageFileId ? (
                    <div className="mt-3">
                      <ClassFileImage id={q.imageFileId} alt="" className="max-h-56 max-w-full rounded-xl border border-slate-200 object-contain" />
                    </div>
                  ) : q.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={q.imageUrl} alt="" referrerPolicy="no-referrer" loading="lazy" className="mt-3 max-h-56 max-w-full rounded-xl border border-slate-200 object-contain" />
                  )}

                  <Answer q={q} />

                  {q.type === 'short' && q.acceptedAnswers.length > 0 && (
                    <p className="mt-2 text-xs text-emerald-700">Accepted: {q.acceptedAnswers.join(' · ')}</p>
                  )}
                  {q.explanation && <p className="mt-2 rounded-lg bg-sky-50 p-2.5 text-xs leading-5 text-sky-900">Model answer / note: {q.explanation}</p>}

                  <div className="mt-3 grid gap-3 sm:grid-cols-[9rem_1fr]">
                    <div>
                      <label className="block text-xs font-bold text-slate-600" htmlFor={`marks-${q.id}`}>
                        Marks {q.needsGrading && draft.marks === '' ? '(required)' : ''}
                      </label>
                      <div className="mt-1 flex items-center gap-1.5">
                        <input
                          id={`marks-${q.id}`}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={q.marks}
                          step={0.5}
                          value={draft.marks}
                          onChange={(e) => patch(q.id, { marks: e.target.value })}
                          className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm outline-hidden focus:border-[#3A5A78]"
                        />
                        <span className="text-xs text-slate-400">/ {q.marks}</span>
                      </div>
                      <div className="mt-1.5 flex gap-2 text-[11px] font-bold">
                        <button type="button" onClick={() => patch(q.id, { marks: String(q.marks) })} className="text-emerald-700 hover:underline">Full</button>
                        <button type="button" onClick={() => patch(q.id, { marks: '0' })} className="text-red-600 hover:underline">Zero</button>
                      </div>
                      {!q.needsGrading && !q.graded && <p className="mt-1 text-[11px] text-slate-400">Marked automatically</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600" htmlFor={`fb-${q.id}`}>Feedback for the student (optional)</label>
                      <textarea id={`fb-${q.id}`} rows={2} maxLength={1000} value={draft.feedback} onChange={(e) => patch(q.id, { feedback: e.target.value })} className={`${inputClass} mt-1`} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {waiting > 0 && <p className="text-xs text-amber-700">{waiting} written answer(s) still need marks before the result becomes final.</p>}
        </>
      )}
    </ModalFrame>
  );
}