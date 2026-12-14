// frontend/src/components/class/admin/UsersManager.tsx
//
// Super Admin: list, search, create, edit, disable / enable users and
// reset passwords.

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiKey,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiSlash,
  FiCheckCircle,
} from 'react-icons/fi';

import Avatar from '../shared/Avatar';

import {
  apiError,
  getPermissionCatalog,
  listClassUsers,
  resetClassUserPassword,
  updateClassUser,
  type ClassRole,
  type ClassUserRecord,
  type ClassUsersPage,
  type PermissionCatalog,
} from '@/lib/class/classApi';
import { ROLE_LABEL } from '../shared/classRoles';
import TempPasswordModal, { type TempCredentials } from './TempPasswordModal';
import UserFormModal from './UserFormModal';

const PAGE_SIZE = 20;

const TABS: { key: 'all' | ClassRole; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'admin', label: 'Admins' },
  { key: 'teacher', label: 'Teachers' },
  { key: 'student', label: 'Students' },
];

const roleStyle: Record<ClassRole, string> = {
  super_admin: 'bg-[#263D55] text-white',
  admin: 'bg-indigo-50 text-indigo-700',
  teacher: 'bg-amber-50 text-amber-700',
  student: 'bg-slate-100 text-slate-700',
};

function formatDate(value: string | null) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Dhaka',
  }).format(date);
}

export default function UsersManager() {
  const [role, setRole] = useState<'all' | ClassRole>('all');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<ClassUsersPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [catalog, setCatalog] = useState<PermissionCatalog | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClassUserRecord | null>(null);
  const [credentials, setCredentials] = useState<TempCredentials | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    getPermissionCatalog().then(setCatalog).catch(() => undefined);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await listClassUsers({
        role: role === 'all' ? undefined : role,
        status: status === 'all' ? undefined : status,
        search: debouncedSearch || undefined,
        page,
        limit: PAGE_SIZE,
      });

      setData(result);
    } catch (err) {
      setError(apiError(err, 'Unable to load users.'));
    } finally {
      setLoading(false);
    }
  }, [role, status, debouncedSearch, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleStatus(user: ClassUserRecord) {
    const disabling = user.status === 'active';

    const question = disabling
      ? `Disable ${user.fullName}? They will be signed out and cannot log in.`
      : `Enable ${user.fullName}?`;

    if (!window.confirm(question)) return;

    setBusyId(user.id);

    try {
      await updateClassUser(user.id, {
        status: disabling ? 'disabled' : 'active',
      });

      toast.success(disabling ? 'User disabled' : 'User enabled');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to change the status.'));
    } finally {
      setBusyId(null);
    }
  }

  async function resetPassword(user: ClassUserRecord) {
    if (
      !window.confirm(
        `Reset the password of ${user.fullName}? They will be signed out and must choose a new password at the next login.`,
      )
    ) {
      return;
    }

    setBusyId(user.id);

    try {
      const result = await resetClassUserPassword(user.id);

      setCredentials({
        name: user.fullName,
        email: user.email,
        password: result.temporaryPassword,
        emailSent: result.emailSent,
        kind: 'reset',
      });
    } catch (err) {
      toast.error(apiError(err, 'Unable to reset the password.'));
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">
            Users &amp; permissions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create Admin and Teacher accounts and control what each person can do.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#263D55]"
        >
          <FiPlus aria-hidden="true" /> Add Admin / Teacher
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-soft">
        {/* filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="flex flex-wrap gap-1">
            {TABS.map((tab) => {
              const count =
                data && tab.key !== 'all' ? data.counts[tab.key] : undefined;

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setRole(tab.key);
                    setPage(1);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    role === tab.key
                      ? 'bg-[#263D55] text-white'
                      : 'text-slate-600 hover:bg-[#F5F8FB]'
                  }`}
                >
                  {tab.label}
                  {count !== undefined && (
                    <span className="ml-2 text-xs opacity-70">{count}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <FiSearch
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, ID..."
                maxLength={80}
                className="w-48 rounded-xl border border-slate-200 bg-[#F5F8FB] py-2.5 pl-9 pr-3 text-sm outline-hidden focus:border-[#3A5A78] sm:w-60"
              />
            </label>

            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-[#F5F8FB] px-3 py-2.5 text-sm font-semibold outline-hidden"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>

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

        {/* table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-[#F5F8FB] text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                {['User', 'Role', 'Status', 'Last login', 'Actions'].map((name) => (
                  <th key={name} scope="col" className="px-4 py-3.5">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {data?.rows.map((user) => {
                const manageable = user.role !== 'super_admin';
                const staff = user.role === 'admin' || user.role === 'teacher';

                return (
                  <tr key={user.id} className="hover:bg-[#F5F8FB]/60">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar
                          userId={user.id}
                          name={user.fullName}
                          avatar={user.avatar}
                          size={44}
                        />

                        <div className="min-w-0">
                          <p className="font-bold text-slate-900">
                            {user.fullName}
                          </p>

                          <p className="break-all text-xs text-slate-500">
                            {user.email}
                          </p>

                          {user.studentId && (
                            <p className="text-xs font-semibold text-[#3A5A78]">
                              {user.studentId}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${roleStyle[user.role]}`}>
                        {ROLE_LABEL[user.role]}
                      </span>
                      {staff && (
                        <p className="mt-1 text-xs text-slate-400">
                          {user.permissions.length} permission(s)
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          user.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {user.status === 'active' ? 'Active' : 'Disabled'}
                      </span>
                      {user.mustChangePassword && (
                        <p className="mt-1 text-xs text-amber-700">Temporary password</p>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                      {formatDate(user.lastLoginAt)}
                    </td>

                    <td className="px-4 py-4">
                      {manageable ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(user);
                              setFormOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <FiEdit2 aria-hidden="true" /> Edit
                          </button>

                          <button
                            type="button"
                            disabled={busyId === user.id}
                            onClick={() => void resetPassword(user)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            <FiKey aria-hidden="true" /> Reset password
                          </button>

                          <button
                            type="button"
                            disabled={busyId === user.id}
                            onClick={() => void toggleStatus(user)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-50 ${
                              user.status === 'active'
                                ? 'border-red-200 text-red-600 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {user.status === 'active' ? (
                              <><FiSlash aria-hidden="true" /> Disable</>
                            ) : (
                              <><FiCheckCircle aria-hidden="true" /> Enable</>
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {loading && !data && (
            <div className="flex h-40 items-center justify-center gap-3 text-sm text-slate-500">
              <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading users...
            </div>
          )}

          {!loading && data && data.rows.length === 0 && (
            <div className="flex h-40 items-center justify-center text-sm text-slate-500">
              No users found.
            </div>
          )}
        </div>

        {/* pagination */}
        {data && data.total > 0 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
            <span>
              {data.total.toLocaleString()} user(s) · page {data.page} of {totalPages}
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

      {formOpen && (
        <UserFormModal
          user={editing}
          catalog={catalog}
          onClose={() => setFormOpen(false)}
          onCreated={(result) => {
            setFormOpen(false);
            setCredentials({
              name: result.user.fullName,
              email: result.user.email,
              password: result.temporaryPassword,
              emailSent: result.emailSent,
              kind: 'created',
            });
            void load();
          }}
          onUpdated={() => {
            setFormOpen(false);
            void load();
          }}
        />
      )}

      {credentials && (
        <TempPasswordModal
          credentials={credentials}
          onClose={() => setCredentials(null)}
        />
      )}
    </div>
  );
}