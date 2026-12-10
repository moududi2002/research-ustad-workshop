// frontend/src/components/class/assess/ExamFormModal.tsx
//
// Create / edit an exam: settings (time, random, negative marking) and
// questions of every type.

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FiPlus } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  saveExam,
  type ExamBody,
  type ManagedExam,
  type PublishStatus,
} from '@/lib/class/classAssessApi';
import { fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../shared/ModalFrame';
import ExamQuestionEditor, {
  blankQuestion,
  fromQuestion,
  questionBody,
  questionProblem,
  type DraftQuestion,
} from './ExamQuestionEditor';

const NEGATIVE_CHOICES = [
  { value: 0, label: 'Off (no marks taken off)' },
  { value: 0.25, label: '1/4 of the marks for a wrong answer' },
  { value: 0.33, label: '1/3 of the marks for a wrong answer' },
  { value: 0.5, label: '1/2 of the marks for a wrong answer' },
  { value: 1, label: 'Full marks for a wrong answer' },
];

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
  const [negative, setNegative] = useState(exam?.negativeMarking ?? 0);
  const [shuffleQuestions, setShuffleQuestions] = useState(exam?.shuffleQuestions ?? false);
  const [shuffleOptions, setShuffleOptions] = useState(exam?.shuffleOptions ?? false);
  const [pool, setPool] = useState(String(exam?.questionPoolSize ?? 0));
  const [monitor, setMonitor] = useState(exam?.monitor ?? false);
  const [violationLimit, setViolationLimit] = useState(String(exam?.violationLimit ?? 0));
  const [questions, setQuestions] = useState<DraftQuestion[]>(
    exam?.questions.length ? exam.questions.map(fromQuestion) : [blankQuestion()],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const poolSize = Number(pool) || 0;
  const randomPick = poolSize > 0 && poolSize < questions.length;
  const sumMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  // With a random pick every student gets this many questions of equal marks.
  const total = randomPick ? poolSize * (Number(questions[0]?.marks) || 0) : sumMarks;

  const patch = (key: number, change: Partial<DraftQuestion>) =>
    setQuestions((rows) => rows.map((q) => (q.key === key ? { ...q, ...change } : q)));

  const move = (index: number, step: number) =>
    setQuestions((rows) => {
      const next = [...rows];
      const target = index + step;

      if (target < 0 || target >= next.length) return rows;

      [next[index], next[target]] = [next[target], next[index]];

      return next;
    });

  function validate(): string {
    if (!locked) {
      for (let i = 0; i < questions.length; i += 1) {
        const problem = questionProblem(questions[i], i);

        if (problem) return problem;
      }

      if (poolSize > questions.length) return `The random pick (${poolSize}) is more than the number of questions (${questions.length}).`;

      if (randomPick && questions.some((q) => Number(q.marks) !== Number(questions[0].marks))) {
        return 'A random pick needs the same marks for every question.';
      }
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
      shuffleQuestions,
      shuffleOptions,
      monitor,
      violationLimit: monitor ? Number(violationLimit) : 0,
      status,
    };

    // Once students have started, the paper and the marking rules are fixed.
    if (!locked) {
      body.negativeMarking = negative;
      body.questionPoolSize = poolSize;
      body.questions = questions.map(questionBody);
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

        <Field label="Negative marking">
          <select value={negative} disabled={locked} onChange={(e) => setNegative(Number(e.target.value))} className={inputClass}>
            {NEGATIVE_CHOICES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-slate-500">Applies to choice questions and short answers that are checked automatically. Blank answers lose nothing.</span>
        </Field>

        <Field label="Random pick (questions per student)">
          <input type="number" min={0} max={100} disabled={locked} value={pool} onChange={(e) => setPool(e.target.value)} className={inputClass} />
          <span className="mt-1 block text-xs text-slate-500">0 = everyone gets every question. Otherwise each student gets this many random questions; all questions need the same marks.</span>
        </Field>

        <label className="flex items-start gap-3 rounded-xl bg-[#F5F8FB] p-3 text-sm text-slate-700">
          <input type="checkbox" checked={shuffleQuestions} onChange={(e) => setShuffleQuestions(e.target.checked)} className="mt-1 h-4 w-4 accent-[#3A5A78]" />
          <span>Shuffle the order of questions for each student.</span>
        </label>

        <label className="flex items-start gap-3 rounded-xl bg-[#F5F8FB] p-3 text-sm text-slate-700">
          <input type="checkbox" checked={shuffleOptions} onChange={(e) => setShuffleOptions(e.target.checked)} className="mt-1 h-4 w-4 accent-[#3A5A78]" />
          <span>Shuffle the options of choice questions for each student.</span>
        </label>

        <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3 sm:col-span-2">
          <label className="flex items-start gap-3 text-sm text-slate-700">
            <input type="checkbox" checked={monitor} onChange={(e) => setMonitor(e.target.checked)} className="mt-1 h-4 w-4 accent-[#3A5A78]" />
            <span>
              <strong>Monitor this exam</strong>
              <span className="block text-xs text-slate-500">Record when a student leaves the exam page, switches tab, copies or pastes. You can read the log when you check the answers. Students are told that the exam is monitored.</span>
            </span>
          </label>

          {monitor && (
            <div className="mt-3 sm:max-w-sm">
              <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor="violation-limit">Submit automatically after</label>
              <select id="violation-limit" value={violationLimit} onChange={(e) => setViolationLimit(e.target.value)} className={inputClass}>
                <option value="0">Never (only record)</option>
                {[2, 3, 5, 10].map((n) => (
                  <option key={n} value={n}>{n} times away from the exam page</option>
                ))}
              </select>
              <span className="mt-1 block text-xs text-slate-500">A browser cannot stop cheating. It only reports what it sees, so use the automatic submit with care (a weak connection can also look like leaving).</span>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-slate-100 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-extrabold text-[#263D55]">
            Questions <span className="text-sm font-semibold text-slate-400">({questions.length} · {total} marks{randomPick ? ` per student, ${poolSize} picked at random` : ''})</span>
          </h3>
          {!locked && (
            <button type="button" onClick={() => setQuestions((rows) => [...rows, blankQuestion(rows[rows.length - 1]?.type ?? 'single')])} disabled={questions.length >= 100} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-[#3A5A78] hover:bg-slate-50 disabled:opacity-50">
              <FiPlus aria-hidden="true" /> Add question
            </button>
          )}
        </div>

        {locked && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
            {exam.attemptCount} student(s) already started this exam, so the questions and the marking rules cannot be changed.
            You can still edit the title, time, status and shuffle options.
          </p>
        )}

        <ol className="mt-4 space-y-4">
          {questions.map((q, index) => (
            <ExamQuestionEditor
              key={q.key}
              q={q}
              index={index}
              count={questions.length}
              locked={locked}
              batchId={batchId}
              onChange={(change) => patch(q.key, change)}
              onMove={(step) => move(index, step)}
              onRemove={() => setQuestions((rows) => rows.filter((x) => x.key !== q.key))}
            />
          ))}
        </ol>
      </div>

      <FormError message={error} />
    </ModalFrame>
  );
}