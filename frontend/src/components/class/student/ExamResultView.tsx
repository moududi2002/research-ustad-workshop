// frontend/src/components/class/student/ExamResultView.tsx

'use client';

import Link from 'next/link';
import { FiArrowLeft, FiCheck, FiClock, FiX } from 'react-icons/fi';

import {
  QUESTION_TYPE_LABEL,
  type ExamAnswer,
  type ExamResult,
  type ExamReviewItem,
} from '@/lib/class/classAssessApi';
import { formatBytes } from '@/lib/class/classFilesApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import ClassFileImage from '../shared/ClassFileImage';
import FileDownloadButton from '../shared/FileDownloadButton';

const isLink = (value: string) => /^https?:\/\//i.test(value.trim());

const marks = (n: number) => String(Math.round(n * 100) / 100);

function YourText({ type, value, file }: { type: ExamReviewItem['type']; value: ExamAnswer | null; file: ExamReviewItem['yourFile'] }) {
  if (type === 'file' && file) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-[#F5F8FB] px-4 py-3">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-800">{file.name}</span>
          <span className="block text-xs text-slate-500">{formatBytes(file.size)}</span>
        </span>
        <FileDownloadButton file={file} />
      </div>
    );
  }

  if (typeof value !== 'string') {
    return <p className="mt-2 text-xs text-slate-400">You did not answer this question.</p>;
  }

  if (type === 'file' && isLink(value)) {
    return (
      <a href={value} target="_blank" rel="noopener noreferrer" className="mt-2 block break-all rounded-xl border border-slate-200 bg-[#F5F8FB] px-4 py-3 text-sm font-semibold text-[#3A5A78] underline">
        {value}
      </a>
    );
  }

  return (
    <pre className={`mt-2 max-h-72 overflow-auto whitespace-pre-wrap wrap-break-word rounded-xl border border-slate-200 bg-[#F5F8FB] px-4 py-3 text-sm text-slate-800 ${type === 'code' ? 'font-mono text-[13px]' : 'font-sans'}`}>
      {value}
    </pre>
  );
}

function Choices({ item }: { item: ExamReviewItem }) {
  const mine = new Set(
    Array.isArray(item.yourAnswer) ? item.yourAnswer : typeof item.yourAnswer === 'number' ? [item.yourAnswer] : [],
  );

  const correct = new Set(
    item.type === 'multiple' ? item.correctIndexes : [item.correctIndex],
  );

  const options = item.type === 'truefalse' ? ['True', 'False'] : item.options;

  return (
    <>
      <ul className="mt-3 space-y-2">
        {options.map((option, index) => {
          const right = correct.has(index);
          const picked = mine.has(index);

          return (
            <li key={index} className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm ${right ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : picked ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-200 text-slate-600'}`}>
              {right ? <FiCheck aria-hidden="true" /> : picked ? <FiX aria-hidden="true" /> : <span className="w-4" />}
              <span>{option}</span>
              {picked && <span className="ml-auto text-xs font-bold">Your answer</span>}
            </li>
          );
        })}
      </ul>
      {item.yourAnswer === null && <p className="mt-2 text-xs text-slate-400">You did not answer this question.</p>}
    </>
  );
}

export default function ExamResultView({ result }: { result: ExamResult }) {
  return (
    <div className="space-y-6">
      <Link href={`/class/student/courses/${result.exam.batchSlug ?? result.exam.batchId}/work?tab=exams`} className="inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
        <FiArrowLeft aria-hidden="true" /> Exams & assignments
      </Link>

      <section className="rounded-2xl bg-[#263D55] p-7 text-center text-white shadow-card sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">{result.exam.title}</p>

        {result.pending ? (
          <>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-4 py-1.5 text-sm font-bold text-amber-200">
              <FiClock aria-hidden="true" /> Result pending
            </p>
            <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-200">
              Your exam is submitted. A teacher is reading your written answers
              ({result.pendingCount} to mark). The final result will appear here, and you will get a notification.
            </p>
            {result.provisionalScore !== null && (
              <p className="mt-4 text-xs text-slate-300">
                Marks so far from automatic questions: {marks(result.provisionalScore)} (not final)
              </p>
            )}
          </>
        ) : (
          <>
            <p className="mt-3 font-display text-5xl font-extrabold">
              {marks(result.score ?? 0)}<span className="text-2xl text-slate-300"> / {result.totalMarks}</span>
            </p>
            <p className="mt-1 text-sm text-slate-200">{result.percent}%</p>

            {result.passed !== null && (
              <p className={`mx-auto mt-4 inline-block rounded-full px-4 py-1.5 text-sm font-bold ${result.passed ? 'bg-emerald-400/20 text-emerald-200' : 'bg-red-400/20 text-red-200'}`}>
                {result.passed ? 'Passed' : 'Not passed'}
              </p>
            )}
          </>
        )}

        <p className="mt-4 text-xs text-slate-300">
          Submitted {formatDhaka(result.submittedAt)}
          {result.autoSubmitted ? ' · submitted automatically when time was over' : ''}
        </p>
      </section>

      {result.teacherFeedback.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-extrabold text-[#263D55]">Teacher&apos;s feedback</h2>
          {result.teacherFeedback.map((item) => (
            <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800">{item.text}</p>
                <span className="shrink-0 rounded-full bg-[#F5F8FB] px-3 py-1 text-xs font-bold text-slate-600">{marks(item.earned)} / {item.marks}</span>
              </div>
              <p className="mt-2 whitespace-pre-line rounded-xl bg-[#F5F8FB] p-3 text-sm leading-6 text-slate-700">{item.feedback}</p>
            </article>
          ))}
        </section>
      )}

      {result.review ? (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-extrabold text-[#263D55]">Review</h2>

          {result.review.map((item, index) => (
            <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="whitespace-pre-line font-semibold text-slate-900"><span className="mr-2 text-slate-400">{index + 1}.</span>{item.text}</p>
                  <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{QUESTION_TYPE_LABEL[item.type]}</p>
                </div>
                <span className="shrink-0 rounded-full bg-[#F5F8FB] px-3 py-1 text-xs font-bold text-slate-600">{marks(item.earned)} / {item.marks}</span>
              </div>

              {item.imageFileId ? (
                <div className="mt-3">
                  <ClassFileImage id={item.imageFileId} alt={`Picture for question ${index + 1}`} className="max-h-64 max-w-full rounded-xl border border-slate-200 object-contain" />
                </div>
              ) : item.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.imageUrl} alt={`Picture for question ${index + 1}`} referrerPolicy="no-referrer" loading="lazy" className="mt-3 max-h-64 max-w-full rounded-xl border border-slate-200 object-contain" />
              )}

              {['single', 'multiple', 'truefalse'].includes(item.type) ? (
                <Choices item={item} />
              ) : (
                <>
                  <YourText type={item.type} value={item.yourAnswer} file={item.yourFile} />
                  {item.type === 'short' && item.acceptedAnswers.length > 0 && (
                    <p className="mt-2 text-xs text-emerald-700">Accepted: {item.acceptedAnswers.join(' · ')}</p>
                  )}
                </>
              )}

              {item.explanation && (
                <p className="mt-3 whitespace-pre-line rounded-xl bg-sky-50 p-3 text-sm leading-6 text-sky-900">{item.explanation}</p>
              )}
              {item.feedback && (
                <p className="mt-3 whitespace-pre-line rounded-xl bg-[#F5F8FB] p-3 text-sm leading-6 text-slate-700"><strong>Teacher:</strong> {item.feedback}</p>
              )}
            </article>
          ))}
        </section>
      ) : (
        !result.pending && (
          <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-soft">
            The correct answers are not shown for this exam.
          </p>
        )
      )}
    </div>
  );
}