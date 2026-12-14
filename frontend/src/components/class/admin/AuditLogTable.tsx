// frontend/src/components/class/admin/AuditLogTable.tsx
//
// Super Admin: activity log (who did what, when, from where).

'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiSearch,
} from 'react-icons/fi';

import {
  apiError,
  listAuditLogs,
  type AuditLogPage,
} from '@/lib/class/classApi';
import { ROLE_LABEL } from '../shared/classRoles';
import Avatar from '../shared/Avatar';

const PAGE_SIZE = 25;

const GROUPS = [
  { key: '', label: 'All activity' },
  { key: 'auth', label: 'Login & passwords' },
  { key: 'user', label: 'User management' },
  { key: 'student', label: 'Student registration' },
  { key: 'academic', label: 'Courses & classes' },
  { key: 'enrollment', label: 'Enrollment' },
  { key: 'routine', label: 'Routine' },
  { key: 'resource', label: 'Resources' },
  { key: 'exam', label: 'Exams' },
  { key: 'assignment', label: 'Assignments' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'notice', label: 'Notices' },
  { key: 'forum', label: 'Forum' },
  { key: 'payment', label: 'Payments' },
  { key: 'backup', label: 'Backup' },
  { key: 'program', label: 'Programs & Student IDs' },
  { key: 'certificate', label: 'Certificates' },
];

const ACTION_LABEL: Record<string, { label: string; tone: string }> = {
  'auth.login': { label: 'Logged in', tone: 'bg-emerald-50 text-emerald-700' },
  'auth.login_failed': { label: 'Failed login', tone: 'bg-amber-50 text-amber-700' },
  'auth.locked': { label: 'Account locked', tone: 'bg-red-50 text-red-700' },
  'auth.password_changed': { label: 'Changed password', tone: 'bg-indigo-50 text-indigo-700' },
  'auth.reset_requested': { label: 'Requested password reset', tone: 'bg-slate-100 text-slate-700' },
  'auth.password_reset': { label: 'Reset password', tone: 'bg-indigo-50 text-indigo-700' },
  'user.created': { label: 'Created user', tone: 'bg-emerald-50 text-emerald-700' },
  'user.updated': { label: 'Updated user', tone: 'bg-indigo-50 text-indigo-700' },
  'user.disabled': { label: 'Disabled user', tone: 'bg-red-50 text-red-700' },
  'user.enabled': { label: 'Enabled user', tone: 'bg-emerald-50 text-emerald-700' },
  'user.password_reset': { label: 'Reset user password', tone: 'bg-amber-50 text-amber-700' },
  'student.registered': { label: 'Student registered', tone: 'bg-emerald-50 text-emerald-700' },
  'program.ids_synced': { label: 'Student IDs issued', tone: 'bg-emerald-50 text-emerald-700' },
  'program.linked': { label: 'Linked a batch to a program', tone: 'bg-indigo-50 text-indigo-700' },
  'program.unlinked': { label: 'Unlinked a batch from a program', tone: 'bg-amber-50 text-amber-700' },
  'program.synced': { label: 'Synced a program batch', tone: 'bg-indigo-50 text-indigo-700' },
  'backup.created': { label: 'Created a backup', tone: 'bg-emerald-50 text-emerald-700' },
  'backup.auto': { label: 'Automatic backup', tone: 'bg-emerald-50 text-emerald-700' },
  'backup.downloaded': { label: 'Downloaded a backup', tone: 'bg-amber-50 text-amber-700' },
  'backup.verified': { label: 'Checked a backup', tone: 'bg-indigo-50 text-indigo-700' },
  'backup.deleted': { label: 'Deleted a backup', tone: 'bg-red-50 text-red-700' },
  'backup.failed': { label: 'Automatic backup failed', tone: 'bg-red-50 text-red-700' },
  'payment.receipt': { label: 'Downloaded payment receipt', tone: 'bg-indigo-50 text-indigo-700' },
  'payment.exported': { label: 'Exported payments (CSV)', tone: 'bg-amber-50 text-amber-700' },
  'notice.sent': { label: 'Sent notice by email / SMS', tone: 'bg-indigo-50 text-indigo-700' },
  'notice.retried': { label: 'Retried notice delivery', tone: 'bg-amber-50 text-amber-700' },
  'forum.thread_updated': { label: 'Pinned / locked a thread', tone: 'bg-indigo-50 text-indigo-700' },
  'forum.removed': { label: 'Removed forum post', tone: 'bg-red-50 text-red-700' },
  'certificate.issue': { label: 'Issued certificates', tone: 'bg-emerald-50 text-emerald-700' },
  'certificate.retry': { label: 'Sent certificate again', tone: 'bg-amber-50 text-amber-700' },
  'certificate.revoke': { label: 'Revoked certificate', tone: 'bg-red-50 text-red-700' },
  'certificate.restore': { label: 'Restored certificate', tone: 'bg-indigo-50 text-indigo-700' },
};

// "academic.course_created" -> "Course created" for actions without a fixed label.
function humanize(action: string) {
  const text = (action.split('.')[1] || action).replace(/_/g, ' ');

  return text.charAt(0).toUpperCase() + text.slice(1);
}

function toneFor(action: string) {
  if (/deleted|removed|disabled|locked/.test(action)) return 'bg-red-50 text-red-700';
  if (/created|added|registered/.test(action)) return 'bg-emerald-50 text-emerald-700';

  return 'bg-indigo-50 text-indigo-700';
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'Asia/Dhaka',
  }).format(date);
}

export default function AuditLogTable() {
  const [group, setGroup] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<AuditLogPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setData(
        await listAuditLogs({
          group: group || undefined,
          search: debouncedSearch || undefined,
          page,
          limit: PAGE_SIZE,
        }),
      );
    } catch (err) {
      setError(apiError(err, 'Unable to load the activity log.'));
    } finally {
      setLoading(false);
    }
  }, [group, debouncedSearch, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#263D55]">
          Activity log
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Logins, password changes and user management, newest first.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="flex flex-wrap gap-1">
            {GROUPS.map((item) => (
              <button
                key={item.key || 'all'}
                type="button"
                onClick={() => {
                  setGroup(item.key);
                  setPage(1);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  group === item.key
                    ? 'bg-[#263D55] text-white'
                    : 'text-slate-600 hover:bg-[#F5F8FB]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label className="relative">
              <FiSearch
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, IP..."
                maxLength={80}
                className="w-48 rounded-xl border border-slate-200 bg-[#F5F8FB] py-2.5 pl-9 pr-3 text-sm outline-hidden focus:border-[#3A5A78] sm:w-60"
              />
            </label>

            <button
              type="button"
              onClick={() => void load()}
              title="Refresh"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
            >
              <FiRefreshCw className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F5F8FB] text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                {['When', 'Action', 'Who', 'Target', 'IP'].map((name) => (
                  <th key={name} scope="col" className="px-4 py-3.5">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {data?.rows.map((row) => {
                const action = ACTION_LABEL[row.action] ?? {
                  label: humanize(row.action),
                  tone: toneFor(row.action),
                };

                return (
                  <tr key={row.id} className="hover:bg-[#F5F8FB]/60">
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                      {formatDate(row.createdAt)}
                    </td>

                    <td className="px-4 py-3.5">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${action.tone}`}>
                        {action.label}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {row.actorName && (
                          <Avatar userId={row.actorId ?? ''} name={row.actorName} avatar={row.actorAvatar ?? null} size={32} />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800">{row.actorName || '—'}</p>
                          {row.actorRole && (
                            <p className="text-xs text-slate-400">
                              {ROLE_LABEL[row.actorRole as keyof typeof ROLE_LABEL] ?? row.actorRole}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="break-all px-4 py-3.5 text-xs text-slate-600">
                      {row.targetLabel || '—'}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-500">
                      {row.ip || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {loading && !data && (
            <div className="flex h-40 items-center justify-center gap-3 text-sm text-slate-500">
              <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
            </div>
          )}

          {!loading && data && data.rows.length === 0 && (
            <div className="flex h-40 items-center justify-center text-sm text-slate-500">
              No activity found.
            </div>
          )}
        </div>

        {data && data.total > 0 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
            <span>
              {data.total.toLocaleString()} entries · page {data.page} of {totalPages}
            </span>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => value - 1)}
                aria-label="Previous page"
                className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40"
              >
                <FiChevronLeft />
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((value) => value + 1)}
                aria-label="Next page"
                className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40"
              >
                <FiChevronRight />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}