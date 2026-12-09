// frontend/src/components/class/assess/ExamFormModal.tsx
//
// Create / edit an exam with its multiple choice questions.

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FiArrowDown, FiArrowUp, FiPlus, FiTrash2 } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  saveExam,
  type ExamBody,
  type ManagedExam,
  type PublishStatus,
} from '@/lib/class/classAssessApi';
import { fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../shared/ModalFrame';

interface DraftQuestion {
  key: number;
  id?: string;
  text: string;
  options: string[];
  correctIndex: number;
  marks: number;
}

let counter = 0;

const blankQuestion = (): DraftQuestion => ({
  key: ++counter,
  text: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  marks: 1,
});

export default function ExamFormModal({
  batchId,
  exam,
  onClose,
  onSaved,
}: {
  batchId: string;
  exam: ManagedExam | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = exam !== null;
  // Once a student has started, the questions are fixed.
  const locked = editing && exam.attemptCount > 0;

  const [title, setTitle] = useState(exam?.title ?? '');
  const [description, setDescription] = useState(exam?.description ?? '');
  const [duration, setDuration] = useState(String(exam?.durationMinutes ?? 30));
  const [startsAt, setStartsAt] = useState(toDhakaInput(exam?.startsAt));
  const [endsAt, setEndsAt] = useState(toDhakaInput(exam?.endsAt));
  const [passMarks, setPassMarks] = useState(String(exam?.passMarks ?? 0));
  const [showAnswers, setShowAnswers] = useState(exam?.showAnswers ?? false);
  const [status, setStatus] = useState<PublishStatus>(exam?.status ?? 'draft');
  const [questions, setQuestions] = useState<DraftQuestion[]>(
    exam?.questions.length
      ? exam.questions.map((q) => ({ ...q, key: ++counter }))
      : [blankQuestion()],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const total = questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

  const patch = (key: number, change: Partial<DraftQuestion>) =>
    setQuestions((rows) => rows.map((q) => (q.key === key ? { ...q, ...change } : q)));

  const setOption = (key: number, index: number, value: string) =>
    setQuestions((rows) =>
      rows.map((q) =>
        q.key === key ? { ...q, options: q.options.map((o, i) => (i === index ? value : o)) } : q,
      ),
    );

  const addOption = (key: number) =>
    setQuestions((rows) =>
      rows.map((q) => (q.key === key && q.options.length < 6 ? { ...q, options: [...q.options, ''] } : q)),
    );

  const removeOption = (key: number, index: number) =>
    setQuestions((rows) =>
      rows.map((q) => {
        if (q.key !== key || q.options.length <= 2) return q;

        const options = q.options.filter((_, i) => i !== index);
        let correct = q.correctIndex;

        if (index === correct) correct = 0;
        else if (index < correct) correct -= 1;

        return { ...q, options, correctIndex: correct };
      }),
    );

  const move = (index: number, step: number) =>
    setQuestions((rows) => {
      const next = [...rows];
      const target = index + step;

      if (target < 0 || target >= next.length) return rows;

      [next[index], next[target]] = [next[target], next[index]];

      return next;
    });

  function validate(): string {
    if (locked) return '';

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const label = `Question ${i + 1}`;
      const options = q.options.map((o) => o.trim());

      if (q.text.trim().length < 3) return `${label}: write the question.`;
      if (options.some((o) => !o)) return `${label}: fill every option (or remove the empty one).`;
      if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) return `${label}: two options are the same.`;
      if (!(Number(q.marks) >= 1)) return `${label}: marks must be at least 1.`;
    }

    if (status === 'published' && questions.length === 0) return 'Add at least one question before publishing.';
    if (Number(passMarks) > total) return `Pass marks cannot be more than the total (${total}).`;

    return '';
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    const problem = validate();

    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    setError('');

    const body: Partial<ExamBody> = {
      title: title.trim(),
      description: description.trim(),
      durationMinutes: Number(duration),
      startsAt: fromDhakaInput(startsAt),
      endsAt: fromDhakaInput(endsAt),
      passMarks: Number(passMarks) || 0,
      showAnswers,
      status,
    };

    if (!locked) {
      body.questions = questions.map((q) => ({
        ...(q.id ? { id: q.id } : {}),
        text: q.text.trim(),
        options: q.options.map((o) => o.trim()),
        correctIndex: q.correctIndex,
        marks: Number(q.marks),
      }));
    }

    try {
      await saveExam(batchId, exam?.id ?? null, body);
      toast.success(editing ? 'Exam updated' : 'Exam created');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the exam.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow={editing ? 'Edit exam' : 'New exam'}
      title={editing ? exam.title : 'Create an exam'}
      onClose={onClose}
      busy={saving}
      wide
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label={editing ? 'Save changes' : 'Create exam'} />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title *" className="sm:col-span-2">
          <input required minLength={3} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Instructions (optional)" className="sm:col-span-2">
          <textarea rows={2} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Time limit (minutes) *">
          <input required type="number" min={5} max={300} value={duration} onChange={(e) => setDuration(e.target.value)} className={inputClass} />
        </Field>

        <Field label={`Pass marks (total ${total})`}>
          <input type="number" min={0} max={total} value={passMarks} onChange={(e) => setPassMarks(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Opens at (optional, Dhaka time)">
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Closes at (optional, Dhaka time)">
          <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value as PublishStatus)} className={inputClass}>
            <option value="draft">Draft (students cannot see it)</option>
            <option value="published">Published</option>
          </select>
        </Field>

        <label className="flex items-start gap-3 self-end rounded-xl bg-[#F5F8FB] p-3 text-sm text-slate-700">
          <input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} className="mt-1 h-4 w-4 accent-[#3A5A78]" />
          <span>
            Show correct answers to students after the exam closes.
            <span className="block text-xs text-slate-500">Needs a closing time, so nobody can pass the answers on.</span>
          </span>
        </label>
      </div>

      <div className="border-t border-slate-100 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-extrabold text-[#263D55]">
            Questions <span className="text-sm font-semibold text-slate-400">({questions.length} · {total} marks)</span>
          </h3>
          {!locked && (
            <button type="button" onClick={() => setQuestions((rows) => [...rows, blankQuestion()])} disabled={questions.length >= 100} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-[#3A5A78] hover:bg-slate-50 disabled:opacity-50">
              <FiPlus aria-hidden="true" /> Add question
            </button>
          )}
        </div>

        {locked && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
            {exam.attemptCount} student(s) already started this exam, so the questions cannot be changed.
            You can still edit the title, time and status.
          </p>
        )}

        <ol className="mt-4 space-y-4">
          {questions.map((q, index) => (
            <li key={q.key} className="rounded-2xl border border-slate-200 bg-[#F5F8FB] p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#B07468]">Question {index + 1}</p>
                {!locked && (
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Move up" className="rounded-lg p-2 text-slate-500 hover:bg-white disabled:opacity-30"><FiArrowUp /></button>
                    <button type="button" onClick={() => move(index, 1)} disabled={index === questions.length - 1} aria-label="Move down" className="rounded-lg p-2 text-slate-500 hover:bg-white disabled:opacity-30"><FiArrowDown /></button>
                    <button type="button" onClick={() => setQuestions((rows) => rows.filter((x) => x.key !== q.key))} aria-label="Remove question" className="rounded-lg p-2 text-red-500 hover:bg-white"><FiTrash2 /></button>
                  </div>
                )}
              </div>

              <textarea
                rows={2}
                maxLength={500}
                disabled={locked}
                value={q.text}
                onChange={(e) => patch(q.key, { text: e.target.value })}
                placeholder="Write the question"
                aria-label={`Question ${index + 1} text`}
                className={`${inputClass} mt-2`}
              />

              <div className="mt-3 space-y-2">
                {q.options.map((option, optionIndex) => (
                  <div key={optionIndex} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${q.key}`}
                      checked={q.correctIndex === optionIndex}
                      disabled={locked}
                      onChange={() => patch(q.key, { correctIndex: optionIndex })}
                      aria-label={`Option ${optionIndex + 1} is correct`}
                      className="h-4 w-4 shrink-0 accent-emerald-600"
                    />
                    <input
                      maxLength={200}
                      disabled={locked}
                      value={option}
                      onChange={(e) => setOption(q.key, optionIndex, e.target.value)}
                      placeholder={`Option ${optionIndex + 1}`}
                      aria-label={`Question ${index + 1} option ${optionIndex + 1}`}
                      className={inputClass}
                    />
                    {!locked && q.options.length > 2 && (
                      <button type="button" onClick={() => removeOption(q.key, optionIndex)} aria-label="Remove option" className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-red-500"><FiTrash2 /></button>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                {!locked && q.options.length < 6 ? (
                  <button type="button" onClick={() => addOption(q.key)} className="text-xs font-bold text-[#3A5A78] hover:underline">+ Add option</button>
                ) : <span />}
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                  Marks
                  <input type="number" min={1} max={100} disabled={locked} value={q.marks} onChange={(e) => patch(q.key, { marks: Number(e.target.value) })} className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none" />
                </label>
              </div>
              <p className="mt-2 text-[11px] text-slate-400">Select the round button of the correct option.</p>
            </li>
          ))}
        </ol>
      </div>

      <FormError message={error} />
    </ModalFrame>
  );
}