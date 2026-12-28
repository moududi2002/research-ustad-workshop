// frontend/src/components/class/admin/academic/EnrollmentsManager.tsx
//
// Students of a batch: add, add everyone, suspend / drop / complete, remove.

'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
  FiUserPlus,
  FiUsers,
} from 'react-icons/fi';

import Avatar from '../../shared/Avatar';

import { apiError } from '@/lib/class/classApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import {
  listBatches,
  listCourses,
  listEnrollments,
  removeEnrollment,
  setEnrollmentStatus,
  syncAllStudents,
  type BatchRow,
  type CourseRow,
  type EnrollmentStatus,
  type EnrollmentsPage,
} from '@/lib/class/classAcademicApi';
import AddStudentsModal from './AddStudentsModal';
import { StatusBadge } from './statusBadges';
import { defaultBatchId } from '@/lib/class/defaultBatch';

const PAGE_SIZE = 20;
const SOURCE_LABEL = { manual: 'Added by admin', sync: 'Added with "all students"', auto: 'Joined automatically' };

export default function EnrollmentsManager() {
  const searchParams = useSearchParams();

  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  // The name of the batch, or its id in older links (?batchId=…).
  const wanted = searchParams.get('batch') ?? searchParams.get('batchId') ?? '';
  const [batchId, setBatchId] = useState('');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<EnrollmentsPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listBatches(), listCourses()])
      .then(([batchRows, courseRows]) => {
        setBatches(batchRows);
        setCourses(courseRows);

        // No batch in the link: start with Batch-01 (see defaultBatchId).
        const linked = batchRows.find((row) => row.slug === wanted || row.id === wanted)?.id;

        setBatchId((current) => current || linked || defaultBatchId(batchRows));
      })
      .catch((err) => setError(apiError(err, 'Unable to load batches.')));
  }, [wanted]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    if (!batchId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      setData(
        await listEnrollments({
          batchId,
          status: status === 'all' ? undefined : status,
          search: debouncedSearch || undefined,
          page,
          limit: PAGE_SIZE,
        }),
      );
    } catch (err) {
      setError(apiError(err, 'Unable to load students.'));
    } finally {
      setLoading(false);
    }
  }, [batchId, status, debouncedSearch, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const batch = batches.find((item) => item.id === batchId);
  const courseTitle = (id: string) => courses.find((course) => course.id === id)?.title ?? '';
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  async function changeStatus(id: string, next: EnrollmentStatus) {
    setBusyId(id);

    try {
      await setEnrollmentStatus(id, next);
      toast.success('Status updated');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to change the status.'));
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string, name: string) {
    if (!window.confirm(`Remove ${name} from this batch? Only an admin can add them again. The registration stays; to cancel it too, delete it in Batch Management.`)) return;

    setBusyId(id);

    try {
      await removeEnrollment(id);
      toast.success('Student removed');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to remove the student.'));
    } finally {
      setBusyId(null);
    }
  }

  async function addEveryone() {
    if (!batch) return;

    if (!window.confirm(`Add every active student account to ${batch.code}? Students already in the batch are skipped.`)) return;

    try {
      const result = await syncAllStudents(batch.id);

      toast.success(
        `Added ${result.added}, already in batch ${result.skipped}` +
          (result.full ? `, batch full for ${result.full}` : ''),
      );
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to add the students.'));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Enrollments</h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose a batch, then add or manage its students.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!batch} onClick={() => void addEveryone()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <FiUsers aria-hidden="true" /> Add all students
          </button>
          <button type="button" disabled={!batch} onClick={() => setAdding(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50">
            <FiUserPlus aria-hidden="true" /> Add students
          </button>
        </div>
      </div>

      {batches.length === 0 && !error ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Create a course and a batch first (Courses menu).
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-soft">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
            <select
              aria-label="Batch"
              value={batchId}
              onChange={(e) => { setBatchId(e.target.value); setPage(1); }}
              className="max-w-full rounded-xl border border-slate-200 bg-[#F5F8FB] px-3 py-2.5 text-sm font-semibold outline-hidden"
            >
              {batches.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} · {courseTitle(item.courseId)} · {item.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Status"
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              className="rounded-xl border border-slate-200 bg-[#F5F8FB] px-3 py-2.5 text-sm font-semibold outline-hidden"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="completed">Completed</option>
              <option value="dropped">Dropped</option>
            </select>

            <label className="relative ml-auto">
              <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, ID..."
                maxLength={80}
                className="w-52 rounded-xl border border-slate-200 bg-[#F5F8FB] py-2.5 pl-9 pr-3 text-sm outline-hidden focus:border-[#3A5A78] sm:w-64"
              />
            </label>

            <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50">
              <FiRefreshCw className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          {error && (
            <p role="alert" className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#F5F8FB] text-xs font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  {['Student', 'Student ID', 'Status', 'Joined', 'Actions'].map((name) => (
                    <th key={name} scope="col" className="px-4 py-3.5">{name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F5F8FB]/60">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar
                          userId={row.userId}
                          name={row.fullName}
                          avatar={row.avatar}
                          size={42}
                        />

                        <div className="min-w-0">
                          <p className="font-bold text-slate-900">
                            {row.fullName}
                          </p>

                          <p className="break-all text-xs text-slate-500">
                            {row.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs font-semibold text-[#3A5A78]">{row.studentId ?? '—'}</td>
                    <td className="px-4 py-4"><StatusBadge status={row.status} /></td>
                    <td className="px-4 py-4 text-xs text-slate-500">
                      <p className="whitespace-nowrap">{formatDhaka(row.enrolledAt)}</p>
                      <p className="text-slate-400">{SOURCE_LABEL[row.source]}</p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Status of ${row.fullName}`}
                          value={row.status}
                          disabled={busyId === row.id}
                          onChange={(e) => void changeStatus(row.id, e.target.value as EnrollmentStatus)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold outline-hidden disabled:opacity-50"
                        >
                          <option value="active">Active</option>
                          <option value="suspended">Suspended</option>
                          <option value="completed">Completed</option>
                          <option value="dropped">Dropped</option>
                        </select>
                        <button type="button" disabled={busyId === row.id} onClick={() => void remove(row.id, row.fullName)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">
                          <FiTrash2 aria-hidden="true" /> Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {loading && !data && (
              <div className="flex h-40 items-center justify-center gap-3 text-sm text-slate-500">
                <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
              </div>
            )}

            {!loading && data && data.rows.length === 0 && (
              <div className="flex h-40 items-center justify-center text-sm text-slate-500">
                No students in this batch yet.
              </div>
            )}
          </div>

          {data && data.total > 0 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
              <span>
                {data.total.toLocaleString()} student(s) · page {data.page} of {totalPages}
                {batch && batch.capacity > 0 && ` · seats ${batch.capacity}`}
              </span>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((v) => v - 1)} aria-label="Previous page" className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40"><FiChevronLeft /></button>
                <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((v) => v + 1)} aria-label="Next page" className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40"><FiChevronRight /></button>
              </div>
            </div>
          )}
        </section>
      )}

      {adding && batch && (
        <AddStudentsModal
          batchId={batch.id}
          batchLabel={batch.code}
          onClose={() => setAdding(false)}
          onDone={() => {
            setAdding(false);
            void load();
          }}
        />
      )}
    </div>
  );
}