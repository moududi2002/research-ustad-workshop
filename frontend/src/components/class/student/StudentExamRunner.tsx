// frontend/src/components/class/student/StudentExamRunner.tsx
//
// Take an exam. The time limit is kept by the server: the clock here only
// shows it, and the exam is submitted automatically when time is over.

'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiClock, FiPlay, FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  getExamResult,
  saveExamAnswers,
  startExam,
  submitExam,
  type ExamResult,
  type ExamStart,
} from '@/lib/class/classAssessApi';
import ClassShell from '../shared/ClassShell';
import ExamResultView from './ExamResultView';
import { STUDENT_NAV } from './studentNav';

const clock = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

function Taking({
  exam,
  onDone,
}: {
  exam: ExamStart;
  onDone: (result: ExamResult) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>(exam.answers);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [submitting, setSubmitting] = useState(false);

  // Follow the server clock from the very first render, so a wrong clock on
  // this computer can never end the exam early.
  const offset = useRef(new Date(exam.serverNow).getTime() - Date.now()).current;
  const [tick, setTick] = useState(() => Date.now());
  const left = new Date(exam.deadlineAt).getTime() - (tick + offset);

  useEffect(() => {
    const timer = window.setInterval(() => setTick(Date.now()), 1000);

    return () => window.clearInterval(timer);
  }, []);

  const answersRef = useRef(answers);
  const dirty = useRef(false);
  const finished = useRef(false);
  const examId = exam.exam.id;

  answersRef.current = answers;

  const finish = useCallback(
    async (auto: boolean) => {
      if (finished.current) return;

      finished.current = true;
      setSubmitting(true);

      try {
        const result = await submitExam(examId, answersRef.current);

        if (auto) toast('Time is over. Your exam was submitted.');

        onDone(result);
      } catch (err) {
        finished.current = false;
        setSubmitting(false);
        toast.error(apiError(err, 'Unable to submit. Check your internet and try again.'));
      }
    },
    [examId, onDone],
  );

  // Save the answers shortly after each change.
  useEffect(() => {
    if (!dirty.current) return undefined;

    setSaveState('saving');

    const timer = window.setTimeout(() => {
      saveExamAnswers(examId, answersRef.current)
        .then((r) => {
          dirty.current = false;
          setSaveState('saved');

          if (r.finalized && !finished.current) void finish(true);
        })
        .catch(() => setSaveState('error'));
    }, 800);

    return () => window.clearTimeout(timer);
  }, [answers, examId, finish]);

  // Time over -> submit.
  useEffect(() => {
    if (left <= 0) void finish(true);
  }, [left, finish]);

  // Leaving by mistake.
  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (!finished.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', guard);

    return () => window.removeEventListener('beforeunload', guard);
  }, []);

  const answered = exam.questions.filter((q) => answers[q.id] !== undefined).length;
  const urgent = left <= 5 * 60 * 1000;

  function pick(questionId: string, index: number) {
    dirty.current = true;
    setAnswers((current) => ({ ...current, [questionId]: index }));
  }

  function confirmSubmit() {
    const missing = exam.questions.length - answered;
    const text = missing > 0 ? `${missing} question(s) are not answered. Submit anyway?` : 'Submit your exam now?';

    if (window.confirm(text)) void finish(false);
  }

  return (
    <div className="space-y-5">
      <div className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:shadow-soft">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-extrabold text-[#263D55]">{exam.exam.title}</p>
          <p className="text-xs text-slate-500">
            {answered} / {exam.questions.length} answered ·{' '}
            {saveState === 'saving' ? 'saving...' : saveState === 'error' ? 'not saved, check internet' : 'saved'}
          </p>
        </div>
        <p role="timer" aria-label="Time left" className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-display text-xl font-extrabold tabular-nums ${urgent ? 'bg-red-50 text-red-600' : 'bg-[#F5F8FB] text-[#263D55]'}`}>
          <FiClock aria-hidden="true" /> {clock(left)}
        </p>
      </div>

      {exam.exam.description && (
        <p className="whitespace-pre-line rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600 shadow-soft">{exam.exam.description}</p>
      )}

      {exam.questions.map((question, index) => (
        <fieldset key={question.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
          <legend className="sr-only">Question {index + 1}</legend>
          <div className="flex items-start justify-between gap-3">
            <p className="font-semibold text-slate-900"><span className="mr-2 text-slate-400">{index + 1}.</span>{question.text}</p>
            <span className="shrink-0 rounded-full bg-[#F5F8FB] px-3 py-1 text-xs font-bold text-slate-600">{question.marks} mark{question.marks > 1 ? 's' : ''}</span>
          </div>

          <div className="mt-3 space-y-2">
            {question.options.map((option, optionIndex) => {
              const chosen = answers[question.id] === optionIndex;

              return (
                <label key={optionIndex} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${chosen ? 'border-[#3A5A78] bg-[#3A5A78]/5 font-semibold text-[#263D55]' : 'border-slate-200 text-slate-700 hover:border-[#3A5A78]/40'}`}>
                  <input type="radio" name={question.id} checked={chosen} onChange={() => pick(question.id, optionIndex)} className="h-4 w-4 accent-[#3A5A78]" />
                  {option}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <button type="button" onClick={confirmSubmit} disabled={submitting} className="w-full rounded-xl bg-[#3A5A78] px-6 py-4 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60">
        {submitting ? 'Submitting...' : 'Submit exam'}
      </button>
    </div>
  );
}

export default function StudentExamRunner() {
  const params = useParams<{ examId: string }>();
  const search = useSearchParams();

  const [exam, setExam] = useState<ExamStart | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  const wantsResult = search.get('result') === '1';

  const loadResult = useCallback(async () => {
    try {
      setResult(await getExamResult(params.examId));
    } catch (err) {
      setError(apiError(err, 'Unable to load the result.'));
    }
  }, [params.examId]);

  useEffect(() => {
    if (wantsResult) void loadResult();
  }, [wantsResult, loadResult]);

  async function start() {
    if (starting) return;

    setStarting(true);
    setError('');

    try {
      setExam(await startExam(params.examId));
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;

      // Already submitted, or time ran out: show the result.
      if (status === 409) await loadResult();
      else setError(apiError(err, 'Unable to start the exam.'));
    } finally {
      setStarting(false);
    }
  }

  return (
    <ClassShell nav={STUDENT_NAV}>
      {result ? (
        <ExamResultView result={result} />
      ) : exam ? (
        <Taking exam={exam} onDone={setResult} />
      ) : wantsResult && !error ? (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      ) : (
        <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-soft">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F8FB] text-[#3A5A78]">
            <FiPlay aria-hidden="true" size={22} />
          </span>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Ready to start?</h1>
          <ul className="space-y-1.5 text-left text-sm leading-6 text-slate-600">
            <li>• The timer starts when you press <strong>Start</strong> and cannot be paused.</li>
            <li>• Your answers are saved while you work. If you close the page, you can come back and continue until time is over.</li>
            <li>• You can take the exam only once. It is submitted automatically when time is over.</li>
          </ul>

          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          <button type="button" onClick={() => void start()} disabled={starting} className="w-full rounded-xl bg-[#3A5A78] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60">
            {starting ? 'Starting...' : 'Start / continue exam'}
          </button>
          <Link href="/class/student" className="block text-sm font-bold text-[#3A5A78]">Back to my courses</Link>
        </div>
      )}
    </ClassShell>
  );
}