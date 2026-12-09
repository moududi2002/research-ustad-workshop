// frontend/src/components/class/admin/UserFormModal.tsx
//
// Create an Admin / Teacher, or edit a user (role, permissions, status).

'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FiX } from 'react-icons/fi';

import {
  apiError,
  createClassUser,
  updateClassUser,
  type ClassUserRecord,
  type PermissionCatalog,
  type TemporaryCredentials,
} from '@/lib/class/classApi';

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10 disabled:bg-slate-50 disabled:text-slate-500';

type StaffRole = 'admin' | 'teacher';

export default function UserFormModal({
  user,
  catalog,
  onClose,
  onCreated,
  onUpdated,
}: {
  // null = create a new user
  user: ClassUserRecord | null;
  catalog: PermissionCatalog | null;
  onClose: () => void;
  onCreated: (
    result: TemporaryCredentials & { user: ClassUserRecord },
  ) => void;
  onUpdated: () => void;
}) {
  const editing = user !== null;
  const isStaff = !editing || user.role === 'admin' || user.role === 'teacher';

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [role, setRole] = useState<StaffRole>(
    user?.role === 'teacher' ? 'teacher' : 'admin',
  );
  const [status, setStatus] = useState<'active' | 'disabled'>(
    user?.status ?? 'active',
  );
  const [permissions, setPermissions] = useState<string[]>(
    user?.permissions ?? [],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // New user: start from the role's default permissions.
  useEffect(() => {
    if (!editing && catalog) {
      setPermissions(catalog.defaults[role] ?? []);
    }
  }, [role, catalog, editing]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose();
    };

    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, saving]);

  const groups = useMemo(() => {
    const map = new Map<string, PermissionCatalog['catalog']>();

    for (const item of catalog?.catalog ?? []) {
      map.set(item.group, [...(map.get(item.group) ?? []), item]);
    }

    return Array.from(map.entries());
  }, [catalog]);

  function toggle(key: string) {
    setPermissions((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key],
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');

    try {
      if (!editing) {
        const result = await createClassUser({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          role,
          permissions,
        });

        onCreated(result);
        return;
      }

      await updateClassUser(user.id, {
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        status,
        ...(isStaff ? { role, permissions } : {}),
      });

      toast.success('User updated');
      onUpdated();
    } catch (err) {
      setError(apiError(err, 'Unable to save this user.'));
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-form-title"
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#263D55] p-6 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
              {editing ? 'Edit user' : 'New user'}
            </p>
            <h2 id="user-form-title" className="mt-1 font-display text-xl font-extrabold">
              {editing ? user.fullName : 'Create Admin or Teacher'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="rounded-xl bg-white/15 p-2.5 hover:bg-white/25"
          >
            <FiX size={20} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  Full name *
                </span>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  Email *
                </span>
                <input
                  required
                  type="email"
                  maxLength={254}
                  disabled={editing}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  Phone
                </span>
                <input
                  type="tel"
                  maxLength={20}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className={inputClass}
                />
              </label>

              {isStaff && (
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">
                    Role *
                  </span>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as StaffRole)}
                    className={inputClass}
                  >
                    <option value="admin">Admin</option>
                    <option value="teacher">Teacher</option>
                  </select>
                </label>
              )}

              {editing && (
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">
                    Status
                  </span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'active' | 'disabled')}
                    className={inputClass}
                  >
                    <option value="active">Active</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </label>
              )}
            </div>

            {isStaff && (
              <div className="rounded-2xl border border-slate-200 bg-[#F5F8FB] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#263D55]">Permissions</p>
                    <p className="text-xs text-slate-500">
                      Choose what this {role} can manage.
                    </p>
                  </div>

                  {catalog && (
                    <button
                      type="button"
                      onClick={() => setPermissions(catalog.defaults[role] ?? [])}
                      className="text-xs font-bold text-[#3A5A78] hover:underline"
                    >
                      Use {role} defaults
                    </button>
                  )}
                </div>

                {!catalog ? (
                  <p className="mt-4 text-sm text-slate-500">Loading permissions...</p>
                ) : (
                  <div className="mt-4 space-y-4">
                    {groups.map(([group, items]) => (
                      <div key={group}>
                        <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-[#B07468]">
                          {group}
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {items.map((item) => (
                            <label
                              key={item.key}
                              className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm"
                            >
                              <input
                                type="checkbox"
                                checked={permissions.includes(item.key)}
                                onChange={() => toggle(item.key)}
                                className="mt-0.5 h-4 w-4 shrink-0 accent-[#3A5A78]"
                              />
                              <span className="leading-5 text-slate-700">{item.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!editing && (
              <p className="rounded-xl bg-[#F5F8FB] p-4 text-xs leading-5 text-slate-600">
                A temporary password is generated and emailed to the user. You
                will also see it once on the next screen. They must change it
                at the first login.
              </p>
            )}

            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}
          </div>

          <div className="flex shrink-0 justify-end gap-3 border-t border-slate-100 bg-slate-50 p-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#3A5A78] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}