// frontend/src/components/class/student/ExamResultView.tsx

'use client';

import Link from 'next/link';
import { FiArrowLeft, FiCheck, FiX } from 'react-icons/fi';

import type { ExamResult } from '@/lib/class/classAssessApi';
import { formatDhaka } from '@/lib/class/dhakaTime';

export default function ExamResultView({ result }: { result: ExamResult }) {
  return (
    <div className="space-y-6">
      <Link href={`/class/student/courses/${result.exam.batchId}/work?tab=exams`} className="inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
        <FiArrowLeft aria-hidden="true" /> Exams & assignments
      </Link>

      <section className="rounded-2xl bg-[#263D55] p-7 text-center text-white shadow-card sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">{result.exam.title}</p>
        <p className="mt-3 font-display text-5xl font-extrabold">
          {result.score}<span className="text-2xl text-slate-300"> / {result.totalMarks}</span>
        </p>
        <p className="mt-1 text-sm text-slate-200">{result.percent}%</p>

        {result.passed !== null && (
          <p className={`mx-auto mt-4 inline-block rounded-full px-4 py-1.5 text-sm font-bold ${result.passed ? 'bg-emerald-400/20 text-emerald-200' : 'bg-red-400/20 text-red-200'}`}>
            {result.passed ? 'Passed' : 'Not passed'}
          </p>
        )}

        <p className="mt-4 text-xs text-slate-300">
          Submitted {formatDhaka(result.submittedAt)}
          {result.autoSubmitted ? ' · submitted automatically when time was over' : ''}
        </p>
      </section>

      {result.review ? (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-extrabold text-[#263D55]">Review</h2>

          {result.review.map((item, index) => (
            <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-slate-900"><span className="mr-2 text-slate-400">{index + 1}.</span>{item.text}</p>
                <span className="shrink-0 rounded-full bg-[#F5F8FB] px-3 py-1 text-xs font-bold text-slate-600">{item.earned} / {item.marks}</span>
              </div>

              <ul className="mt-3 space-y-2">
                {item.options.map((option, optionIndex) => {
                  const correct = optionIndex === item.correctIndex;
                  const mine = optionIndex === item.yourAnswer;

                  return (
                    <li key={optionIndex} className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm ${correct ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : mine ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-200 text-slate-600'}`}>
                      {correct ? <FiCheck aria-hidden="true" /> : mine ? <FiX aria-hidden="true" /> : <span className="w-4" />}
                      <span>{option}</span>
                      {mine && <span className="ml-auto text-xs font-bold">Your answer</span>}
                    </li>
                  );
                })}
              </ul>

              {item.yourAnswer === null && <p className="mt-2 text-xs text-slate-400">You did not answer this question.</p>}
            </article>
          ))}
        </section>
      ) : (
        <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-soft">
          The correct answers are not shown for this exam.
        </p>
      )}
    </div>
  );
}