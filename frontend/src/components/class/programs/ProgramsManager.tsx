// frontend/src/components/class/programs/ProgramsManager.tsx
//
// Admin: the programs people registered for (workshop, course), how many
// have an LMS account, the batches linked to each, and the Student IDs.

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiArrowRight, FiHash, FiRefreshCw, FiUsers } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  getPrograms,
  syncProgramBatch,
  syncStudentIds,
  syncSummary,
  type ProgramsOverview,
} from '@/lib/class/classProgramsApi';
import { StatusBadge } from '../admin/academic/statusBadges';
import { useClassUser } from '../shared/ClassGuard';
import { ErrorBox } from '../assess/AssessUi';
import { Stat } from '../reports/ReportCharts';

const KIND_LABEL = { workshop: 'Workshop', course: 'Course' } as const;

export default function ProgramsManager() {
  const user = useClassUser();
  const canSync = user.role === 'super_admin' || user.permissions.includes('students.manage');

  const [data, setData] = useState<ProgramsOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setData(await getPrograms());
    } catch (err) {
      setError(apiError(err, 'Unable to load programs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function issueIds() {
    if (busy) return;

    setBusy('ids');

    try {
      const result = await syncStudentIds();

      toast.success(
        result.created === 0 && result.migrated === 0
          ? 'Everyone already has a Student ID.'
          : `${result.created} new Student ID${result.created === 1 ? '' : 's'} issued` +
              (result.migrated ? ` · ${result.migrated} account${result.migrated === 1 ? '' : 's'} moved` : ''),
      );
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to issue Student IDs.'));
    } finally {
      setBusy('');
    }
  }

  async function syncBatch(batchId: string) {
    if (busy) return;

    setBusy(batchId);

    try {
      const result = await syncProgramBatch(batchId);

      toast.success(syncSummary(result) || 'Up to date.');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to sync this batch.'));
    } finally {
      setBusy('');
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Programs & Student IDs</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            Everyone who registered for a workshop or course gets one Student ID, and sees all
            their courses under the same email. Link a batch to a program and its students join by
            themselves.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-[#3A5A78]/50 disabled:opacity-60"
        >
          <FiRefreshCw className={loading ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
        </button>
      </div>

      <ErrorBox message={error} />

      {!data && loading && (
        <div className="flex h-40 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {data && (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#3A5A78]">
                  <FiHash aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#263D55]">Student IDs</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Format <strong className="text-slate-700">RU-2412-0001</strong>, in the order
                    people registered. Older IDs (RU-WS01-…, RU-RFC01-…) keep working for login.
                    New registrations get their ID automatically every few minutes.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-display text-3xl font-extrabold text-[#263D55]">{data.students.total}</p>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">IDs issued</p>
                </div>

                {canSync && (
                  <button
                    type="button"
                    onClick={() => void issueIds()}
                    disabled={busy !== ''}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#263D55] disabled:opacity-60"
                  >
                    <FiRefreshCw className={busy === 'ids' ? 'animate-spin' : ''} aria-hidden="true" />
                    {busy === 'ids' ? 'Working...' : 'Issue IDs now'}
                  </button>
                )}
              </div>
            </div>
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {data.programs.map((program) => (
              <section key={program.key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-[#F5F8FB] px-3 py-1 text-xs font-bold text-[#3A5A78]">
                      {KIND_LABEL[program.kind]} · {program.shortTitle}
                    </span>
                    <h2 className="mt-2 font-display text-lg font-bold text-[#263D55]">{program.title}</h2>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <Stat label="Registered" value={program.registered} />
                  <Stat label="Have account" value={program.withAccount} tone="good" />
                  <Stat
                    label="Waiting"
                    value={program.waiting}
                    hint="no account yet"
                    tone={program.waiting > 0 ? 'warn' : 'normal'}
                  />
                </div>

                <h3 className="mb-2 mt-6 text-sm font-bold text-slate-700">Linked batches</h3>

                {program.batches.length === 0 ? (
                  <p className="rounded-xl bg-[#F5F8FB] p-4 text-xs leading-5 text-slate-500">
                    No batch is linked yet. When you create a batch, choose this program under
                    “Registered students from”.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {program.batches.map((batch) => (
                      <li
                        key={batch.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-800">
                            {batch.name} <span className="font-medium text-slate-500">· {batch.code}</span>
                          </p>
                          <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                            <FiUsers aria-hidden="true" /> {batch.enrolled} enrolled
                            {batch.courseTitle && <span className="truncate">· {batch.courseTitle}</span>}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <StatusBadge status={batch.status} />
                          {canSync && (
                            <button
                              type="button"
                              onClick={() => void syncBatch(batch.id)}
                              disabled={busy !== ''}
                              aria-label={`Sync ${batch.name}`}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-bold text-[#3A5A78] hover:border-[#3A5A78]/50 disabled:opacity-60"
                            >
                              <FiRefreshCw className={busy === batch.id ? 'animate-spin' : ''} aria-hidden="true" />
                              Sync
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <Link
            href="/class/admin/courses"
            className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78] hover:underline"
          >
            Create a batch <FiArrowRight aria-hidden="true" />
          </Link>
        </>
      )}
    </>
  );
}