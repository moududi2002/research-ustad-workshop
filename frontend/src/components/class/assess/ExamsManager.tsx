// frontend/src/components/class/assess/ExamsManager.tsx
//
// Exams of a batch. Used by Admin (exams.manage) and Teacher.

'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiBarChart2, FiClock, FiEdit2, FiEye, FiEyeOff, FiPlus, FiTrash2 } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  deleteExam,
  getManagedExams,
  setExamStatus,
  type ManagedExam,
} from '@/lib/class/classAssessApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox, PageHeader, Pill, useBatchData } from './AssessUi';
import ExamAttemptsModal from './ExamAttemptsModal';
import ExamFormModal from './ExamFormModal';

export default function ExamsManager() {
  const { batches, batchId, setBatchId, data, loading, error, load, noBatches, noBatchText } =
    useBatchData(getManagedExams, 'exams');

  const [form, setForm] = useState<{ exam: ManagedExam | null } | null>(null);
  const [attempts, setAttempts] = useState<ManagedExam | null>(null);

  async function toggle(exam: ManagedExam) {
    const next = exam.status === 'published' ? 'draft' : 'published';

    try {
      await setExamStatus(exam.id, next);
      toast.success(next === 'published' ? 'Exam published' : 'Exam hidden from students');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to change the status.'));
    }
  }

  async function remove(exam: ManagedExam) {
    if (!window.confirm(`Delete "${exam.title}"?`)) return;

    try {
      await deleteExam(exam.id);
      toast.success('Exam deleted');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the exam.'));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exams"
        text="Timed exams with choice, short, long, code and file questions. Choice questions are marked automatically; written ones are marked by a teacher."
        batches={batches}
        batchId={batchId}
        onBatch={setBatchId}
        loading={loading}
        onRefresh={() => void load()}
        action={
          <button type="button" disabled={!batchId} onClick={() => setForm({ exam: null })} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50">
            <FiPlus aria-hidden="true" /> New exam
          </button>
        }
      />

      <ErrorBox message={error} />
      {noBatches && <EmptyBox>{noBatchText}</EmptyBox>}
      {data && data.rows.length === 0 && <EmptyBox>No exams in this batch yet.</EmptyBox>}

      {data && data.rows.length > 0 && (
        <ul className="space-y-3">
          {data.rows.map((exam) => (
            <li key={exam.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <div className="min-w-0">
                <p className="font-bold text-slate-900">{exam.title}</p>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <Pill tone={exam.status}>{exam.status === 'published' ? 'Published' : 'Draft'}</Pill>
                  <span className="text-slate-500">{exam.questionPoolSize > 0 ? `${exam.questionPoolSize} of ${exam.questionCount}` : exam.questionCount} questions · {exam.totalMarks} marks{exam.passMarks ? ` · pass ${exam.passMarks}` : ''}</span>
                  <span className="inline-flex items-center gap-1 text-slate-500"><FiClock aria-hidden="true" />{exam.durationMinutes} min</span>
                  <span className="text-slate-500">{exam.attemptCount} attempt(s)</span>
                  {exam.negativeMarking > 0 && <span className="rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-700">Negative marking</span>}
                  {exam.questionPoolSize > 0 && <span className="rounded-full bg-sky-50 px-2 py-0.5 font-bold text-sky-700">Random {exam.questionPoolSize}</span>}
                  {(exam.shuffleQuestions || exam.shuffleOptions) && <span className="rounded-full bg-sky-50 px-2 py-0.5 font-bold text-sky-700">Shuffled</span>}
                </p>
                {(exam.startsAt || exam.endsAt) && (
                  <p className="mt-1 text-xs text-slate-400">
                    {exam.startsAt ? `Opens ${formatDhaka(exam.startsAt)}` : 'Open now'}
                    {exam.endsAt ? ` · closes ${formatDhaka(exam.endsAt)}` : ''}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setAttempts(exam)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                  <FiBarChart2 aria-hidden="true" /> Results
                </button>
                <button type="button" onClick={() => void toggle(exam)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                  {exam.status === 'published' ? <><FiEyeOff aria-hidden="true" /> Unpublish</> : <><FiEye aria-hidden="true" /> Publish</>}
                </button>
                <button type="button" onClick={() => setForm({ exam })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                  <FiEdit2 aria-hidden="true" /> Edit
                </button>
                <button type="button" onClick={() => void remove(exam)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">
                  <FiTrash2 aria-hidden="true" /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {form && data && (
        <ExamFormModal
          batchId={data.batch.id}
          exam={form.exam}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            void load();
          }}
        />
      )}

      {attempts && <ExamAttemptsModal examId={attempts.id} title={attempts.title} onClose={() => setAttempts(null)} />}
    </div>
  );
}