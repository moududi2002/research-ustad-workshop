// frontend/src/components/class/assess/AssignmentReview.tsx
//
// Read and mark the work of an assignment: the students on the left, the work
// of one student on the right, with marks and a comment under every section.

'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiArrowLeft, FiChevronLeft, FiRefreshCw, FiSearch } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { getSubmissions, type AssignmentSubmissions, type SubmissionRow } from '@/lib/class/classAssessApi';
import { useNamedAddress } from '@/lib/class/useNamedAddress';
import { formatDhaka } from '@/lib/class/dhakaTime';
import Avatar from '../shared/Avatar';
import FileDownloadButton from '../shared/FileDownloadButton';
import { ErrorBox, Pill } from './AssessUi';
import SubmissionGrader from './SubmissionGrader';

type Filter = 'all' | 'todo' | 'done' | 'missing';

const isTodo = (row: SubmissionRow) => row.submitted && row.marks === null && !row.returnedAt;

const FILTERS: { key: Filter; label: string; test: (row: SubmissionRow) => boolean }[] = [
  { key: 'todo', label: 'To mark', test: isTodo },
  { key: 'done', label: 'Marked', test: (row) => row.marks !== null },
  { key: 'missing', label: 'Not submitted', test: (row) => !row.submitted },
  { key: 'all', label: 'All', test: () => true },
];

function RowState({ row, maxMarks }: { row: SubmissionRow; maxMarks: number }) {
  if (row.cancelled) return <Pill tone="missed">Cancelled</Pill>;
  if (row.marks !== null) return <Pill tone="graded">{row.marks} / {maxMarks}</Pill>;
  if (row.returnedAt) return <Pill tone="returned" />;
  if (row.submitted) return <Pill tone="needs_review">{row.review ? 'Half marked' : 'To mark'}</Pill>;

  return <Pill tone="not_submitted">{row.started ? 'Writing' : 'Not submitted'}</Pill>;
}

export default function AssignmentReview({ backHref }: { backHref: string }) {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const [data, setData] = useState<AssignmentSubmissions | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('');
  const [dirty, setDirty] = useState(false);

  useNamedAddress(assignmentId, data?.assignment.slug);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const next = await getSubmissions(assignmentId);

      setData(next);
      setError('');

      return next;
    } catch (err) {
      setError(apiError(err, 'Unable to load the submissions.'));

      return null;
    } finally {
      setLoading(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    void load().then((next) => {
      if (next?.rows.some(isTodo)) setFilter('todo');
    });
  }, [load]);

  const rows = useMemo(() => {
    const test = FILTERS.find((f) => f.key === filter)!.test;
    const words = search.trim().toLowerCase();

    return (data?.rows ?? []).filter(
      (row) => test(row) && (!words || `${row.fullName} ${row.studentId ?? ''}`.toLowerCase().includes(words)),
    );
  }, [data, filter, search]);

  const current = data?.rows.find((row) => row.userId === selected) ?? null;

  const open = (userId: string) => {
    if (dirty && !window.confirm('You have marks or comments that are not saved. Leave them?')) return;

    setDirty(false);
    setSelected(userId);
    window.scrollTo({ top: 0 });
  };

  // After marking: the next student who still waits.
  async function saved(goNext: boolean) {
    setDirty(false);

    const next = await load();

    if (!goNext || !next) return;

    const from = next.rows.findIndex((row) => row.userId === selected);
    const order = [...next.rows.slice(from + 1), ...next.rows.slice(0, Math.max(from, 0))];

    setSelected(order.find(isTodo)?.userId ?? '');
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="space-y-5">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
        <FiArrowLeft aria-hidden="true" /> All assignments
      </Link>

      <ErrorBox message={error} />

      {!data && !error && (
        <div className="flex h-24 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw aria-hidden="true" className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {data && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
            <div className="min-w-0">
              <h1 className="font-display text-xl font-extrabold text-[#263D55]">{data.assignment.title}</h1>
              <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                <span>Due {formatDhaka(data.assignment.dueAt)}</span>
                <span>{data.assignment.maxMarks} marks</span>
                <span><strong>{data.summary.submitted}</strong> of {data.summary.students} submitted</span>
                <span><strong>{data.summary.graded}</strong> marked</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {data.assignment.instructionFile && <FileDownloadButton file={data.assignment.instructionFile} />}
              <button
                type="button"
                onClick={() => {
                  if (!dirty || window.confirm('You have marks or comments that are not saved. Leave them?')) {
                    setDirty(false);
                    void load();
                  }
                }}
                title="Refresh"
                aria-label="Refresh"
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50"
              >
                <FiRefreshCw aria-hidden="true" className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </header>

          <div className="grid items-start gap-5 xl:grid-cols-[19rem_minmax(0,1fr)]">
            <aside className={`rounded-2xl border border-slate-200 bg-white shadow-soft xl:sticky xl:top-4 ${current ? 'hidden xl:block' : ''}`}>
              <div className="space-y-3 border-b border-slate-100 p-4">
                <label className="relative block">
                  <FiSearch aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or Student ID" aria-label="Search students" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-hidden focus:border-[#3A5A78]" />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FILTERS.map((f) => (
                    <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${filter === f.key ? 'bg-[#263D55] text-white' : 'bg-[#F5F8FB] text-slate-600 hover:bg-slate-100'}`}>
                      {f.label} ({data.rows.filter(f.test).length})
                    </button>
                  ))}
                </div>
              </div>
              <ul className="max-h-[70vh] divide-y divide-slate-100 overflow-y-auto" data-testid="students">
                {rows.map((row) => (
                  <li key={row.userId}>
                    <button type="button" onClick={() => open(row.userId)} aria-current={row.userId === selected ? 'true' : undefined} className={`flex w-full items-center gap-3 px-4 py-3 text-left ${row.userId === selected ? 'bg-[#3A5A78]/10' : 'hover:bg-[#F5F8FB]'}`}>
                      <Avatar userId={row.userId} name={row.fullName} avatar={row.avatar} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">{row.fullName}</span>
                        <span className="block truncate text-xs text-slate-500">{row.studentId ?? ''}{row.late ? ' · late' : ''}</span>
                      </span>
                      <RowState row={row} maxMarks={data.assignment.maxMarks} />
                    </button>
                  </li>
                ))}
                {rows.length === 0 && <li className="p-5 text-center text-sm text-slate-500">Nobody here.</li>}
              </ul>
            </aside>

            <div className={current ? '' : 'hidden xl:block'}>
              {current ? (
                <>
                  <button type="button" onClick={() => open('')} className="mb-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#3A5A78] xl:hidden">
                    <FiChevronLeft aria-hidden="true" /> Students
                  </button>
                  <SubmissionGrader
                    // A new version or a refresh starts the form again.
                    key={`${current.userId}:${current.attempt}:${current.gradedAt}:${current.review?.savedAt}:${current.returnedAt}`}
                    assignment={data.assignment}
                    row={current}
                    onDirty={setDirty}
                    onSaved={(goNext) => void saved(goNext)}
                  />
                </>
              ) : (
                <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center text-sm text-slate-500">
                  Choose a student to read the work and give marks.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
