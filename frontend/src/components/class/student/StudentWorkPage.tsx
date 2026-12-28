// frontend/src/components/class/student/StudentWorkPage.tsx
//
// Exams, assignments and results of one batch (tabs).

'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiClock, FiDownload, FiExternalLink, FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  getMyResults,
  getStudentAssignments,
  getStudentExams,
  type MyResults,
  type StudentAssignment,
  type StudentExamRow,
} from '@/lib/class/classAssessApi';
import { downloadResultPdf } from '@/lib/class/classPerformanceApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox, Pill } from '../assess/AssessUi';
import ClassShell from '../shared/ClassShell';
import AssignmentSubmitModal from './AssignmentSubmitModal';
import { STUDENT_NAV } from './studentNav';
import useNamedCourseUrl from './useNamedCourseUrl';

type Tab = 'exams' | 'assignments' | 'results';

const TABS: { key: Tab; label: string }[] = [
  { key: 'exams', label: 'Exams' },
  { key: 'assignments', label: 'Assignments' },
  { key: 'results', label: 'My results' },
];

function ExamsTab({ rows }: { rows: StudentExamRow[] }) {
  if (rows.length === 0) return <EmptyBox>No exams yet.</EmptyBox>;

  return (
    <ul className="space-y-3">
      {rows.map((exam) => (
        <li key={exam.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
          <div className="min-w-0">
            <p className="font-bold text-slate-900">{exam.title}</p>
            {exam.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{exam.description}</p>}
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Pill tone={exam.state} />
              <span className="inline-flex items-center gap-1"><FiClock aria-hidden="true" />{exam.durationMinutes} min</span>
              <span>{exam.questionCount} questions · {exam.totalMarks} marks</span>
            </p>
            {exam.state === 'upcoming' && <p className="mt-1 text-xs text-sky-700">Opens {formatDhaka(exam.startsAt)}</p>}
            {(exam.state === 'open' || exam.state === 'in_progress') && exam.endsAt && (
              <p className="mt-1 text-xs text-slate-400">Closes {formatDhaka(exam.endsAt)}</p>
            )}
          </div>

          <div className="flex items-center gap-3">
            {exam.state === 'submitted' && exam.pending && <Pill tone="pending" />}
            {exam.state === 'submitted' && exam.score !== null && (
              <p className="text-right">
                <span className="font-display text-xl font-extrabold text-[#263D55]">{exam.score}</span>
                <span className="text-sm text-slate-400"> / {exam.totalMarks}</span>
                {exam.passed !== null && <span className="block"><Pill tone={exam.passed ? 'passed' : 'failed'}>{exam.passed ? 'Pass' : 'Fail'}</Pill></span>}
              </p>
            )}

            {(exam.state === 'open' || exam.state === 'in_progress') && (
              <Link href={`/class/student/exams/${exam.slug ?? exam.id}`} className="rounded-xl bg-[#3A5A78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#263D55]">
                {exam.state === 'in_progress' ? 'Continue' : 'Start exam'}
              </Link>
            )}

            {exam.state === 'submitted' && (
              <Link href={`/class/student/exams/${exam.slug ?? exam.id}?result=1`} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
                View result
              </Link>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

const openClass = (a: StudentAssignment) =>
  `rounded-xl px-5 py-2.5 text-sm font-bold ${
    a.state === 'todo' || a.state === 'returned'
      ? 'bg-[#3A5A78] text-white hover:bg-[#263D55]'
      : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
  }`;

function openLabel(a: StudentAssignment) {
  if (a.state === 'todo') return a.sectionCount > 0 ? (a.started ? 'Continue' : 'Start') : 'Open & submit';
  if (a.state === 'returned') return 'Fix & resubmit';

  return a.state === 'submitted' && a.canSubmit ? 'View / edit' : 'View';
}

function AssignmentsTab({
  rows,
  onOpen,
}: {
  rows: StudentAssignment[];
  onOpen: (assignment: StudentAssignment) => void;
}) {
  if (rows.length === 0) return <EmptyBox>No assignments yet.</EmptyBox>;

  return (
    <ul className="space-y-3">
      {rows.map((assignment) => (
        <li key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
          <div className="min-w-0">
            {assignment.className && <p className="text-xs font-semibold text-[#3A5A78]">{assignment.className}</p>}
            <p className="font-bold text-slate-900">{assignment.title}</p>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              {assignment.submission?.cancelled ? <Pill tone="missed">Cancelled</Pill> : <Pill tone={assignment.state} />}
              {assignment.submission?.late && <Pill tone="late">Late</Pill>}
              <span>Due {formatDhaka(assignment.dueAt)}</span>
              <span>{assignment.maxMarks} marks</span>
              {typeof assignment.attemptsLeft === 'number' && <span>{assignment.attempts} sent · {assignment.attemptsLeft} left</span>}
            </p>
            {assignment.state === 'returned' && assignment.submission?.returnNote && (
              <p className="mt-2 line-clamp-2 text-xs text-rose-700">Teacher: {assignment.submission.returnNote}</p>
            )}
          </div>

          <div className="flex items-center gap-3">
            {assignment.state === 'graded' && assignment.submission && (
              <p className="font-display text-xl font-extrabold text-[#263D55]">
                {assignment.submission.marks}<span className="text-sm text-slate-400"> / {assignment.maxMarks}</span>
              </p>
            )}
            {assignment.sectionCount > 0 ? (
              <Link href={`/class/student/assignments/${assignment.slug ?? assignment.id}`} className={openClass(assignment)}>{openLabel(assignment)}</Link>
            ) : (
              <button type="button" onClick={() => onOpen(assignment)} className={openClass(assignment)}>{openLabel(assignment)}</button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function ResultsTab({ data, batchId }: { data: MyResults; batchId: string }) {
  const { summary } = data;
  const [pdfBusy, setPdfBusy] = useState(false);

  async function pdf() {
    if (pdfBusy) return;

    setPdfBusy(true);

    try {
      await downloadResultPdf(batchId, 'Result.pdf');
    } catch (err) {
      toast.error(apiError(err, 'Unable to make the PDF. Please try again in a moment.'));
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link href="/class/student/performance" className="text-sm font-bold text-[#3A5A78] hover:underline">See my progress over time</Link>
        <button type="button" onClick={() => void pdf()} disabled={pdfBusy} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60">
          <FiDownload aria-hidden="true" /> {pdfBusy ? 'Making PDF...' : 'Result PDF'}
        </button>
      </div>

      <section className="grid gap-3 sm:grid-cols-4">
        {[
          ['Marks earned', `${summary.earned} / ${summary.possible}`],
          ['Percentage', summary.percent === null ? '—' : `${summary.percent}%`],
          ['Grade', summary.grade ? summary.grade.letter : '—'],
          ['Graded items', String(data.exams.filter((e) => e.score !== null).length + data.assignments.filter((a) => a.status === 'graded').length)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-soft">
            <p className="font-display text-2xl font-extrabold text-[#263D55]">{value}</p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          </div>
        ))}
      </section>
      <p className="text-xs text-slate-500">The percentage counts only work that is already graded.</p>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
        <h2 className="border-b border-slate-100 bg-[#F5F8FB] px-5 py-3 font-display text-base font-extrabold text-[#263D55]">Exams</h2>
        {data.exams.length === 0 ? <p className="p-5 text-sm text-slate-500">No exams.</p> : (
          <ul className="divide-y divide-slate-100">
            {data.exams.map((exam) => (
              <li key={exam.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span className="font-semibold text-slate-800">{exam.title}</span>
                <span className="flex items-center gap-2">
                  {exam.score === null ? (exam.pending ? <Pill tone="pending" /> : <Pill tone="not_started">Not taken</Pill>) : <strong className="text-[#263D55]">{exam.score} / {exam.totalMarks}</strong>}
                  {exam.passed !== null && <Pill tone={exam.passed ? 'passed' : 'failed'}>{exam.passed ? 'Pass' : 'Fail'}</Pill>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
        <h2 className="border-b border-slate-100 bg-[#F5F8FB] px-5 py-3 font-display text-base font-extrabold text-[#263D55]">Assignments</h2>
        {data.assignments.length === 0 ? <p className="p-5 text-sm text-slate-500">No assignments.</p> : (
          <ul className="divide-y divide-slate-100">
            {data.assignments.map((assignment) => (
              <li key={assignment.id} className="px-5 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">{assignment.title}</span>
                  {assignment.cancelled ? (
                    <Pill tone="missed">Cancelled</Pill>
                  ) : assignment.status === 'graded' ? (
                    <strong className="text-[#263D55]">{assignment.marks} / {assignment.maxMarks}</strong>
                  ) : (
                    <Pill tone={assignment.status} />
                  )}
                </div>
                {assignment.feedback && <p className="mt-1 text-xs text-slate-500">Feedback: {assignment.feedback}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function StudentWorkPage() {
  const params = useParams<{ batchId: string }>();
  useNamedCourseUrl();
  const router = useRouter();
  const search = useSearchParams();

  const requested = search.get('tab');
  const tab: Tab = TABS.some((t) => t.key === requested) ? (requested as Tab) : 'exams';

  const [exams, setExams] = useState<StudentExamRow[] | null>(null);
  const [assignments, setAssignments] = useState<StudentAssignment[] | null>(null);
  const [results, setResults] = useState<MyResults | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<StudentAssignment | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      if (tab === 'exams') setExams(await getStudentExams(params.batchId));
      if (tab === 'assignments') setAssignments(await getStudentAssignments(params.batchId));
      if (tab === 'results') setResults(await getMyResults(params.batchId));
    } catch (err) {
      setError(apiError(err, 'Unable to load this page.'));
    } finally {
      setLoading(false);
    }
  }, [tab, params.batchId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <ClassShell nav={STUDENT_NAV}>
      <Link href={`/class/student/courses/${params.batchId}`} className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
        <FiArrowLeft aria-hidden="true" /> Course
      </Link>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Exams & assignments</h1>
        <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
          <FiRefreshCw className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div role="tablist" className="mb-5 inline-flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-bold">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => router.replace(`/class/student/courses/${params.batchId}/work?tab=${item.key}`)}
            className={`rounded-lg px-4 py-2 ${tab === item.key ? 'bg-white text-[#263D55] shadow-xs' : 'text-slate-500'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <ErrorBox message={error} />

      {!error && tab === 'exams' && (exams ? <ExamsTab rows={exams} /> : <p className="text-sm text-slate-500">Loading...</p>)}
      {!error && tab === 'assignments' && (assignments ? <AssignmentsTab rows={assignments} onOpen={setOpen} /> : <p className="text-sm text-slate-500">Loading...</p>)}
      {!error && tab === 'results' && (results ? <ResultsTab data={results} batchId={params.batchId} /> : <p className="text-sm text-slate-500">Loading...</p>)}

      {open && (
        <AssignmentSubmitModal
          assignment={open}
          onClose={() => setOpen(null)}
          onSaved={() => {
            setOpen(null);
            void load();
          }}
        />
      )}
    </ClassShell>
  );
}