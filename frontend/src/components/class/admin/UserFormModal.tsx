// frontend/src/components/class/admin/UserFormModal.tsx
//
// Create an Admin / Teacher - from an existing member of the Research Ustad
// team page, or as a new user - or edit a user (role, permissions, status,
// profile link).

'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiRefreshCw, FiSearch, FiUser, FiUserPlus, FiUsers, FiX } from 'react-icons/fi';

import {
  apiError,
  createClassUser,
  createClassUserFromTeamMember,
  listTeamMembers,
  updateClassUser,
  type ClassUserRecord,
  type PermissionCatalog,
  type TeamMemberOption,
  type TemporaryCredentials,
} from '@/lib/class/classApi';

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10 disabled:bg-slate-50 disabled:text-slate-500';

type StaffRole = 'admin' | 'teacher';
type Mode = 'team' | 'new';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

function Avatar({ member }: { member: Pick<TeamMemberOption, 'fullName' | 'image'> }) {
  return member.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={member.image}
      alt=""
      loading="lazy"
      className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover"
    />
  ) : (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#263D55] text-sm font-bold text-white">
      {initials(member.fullName) || <FiUser aria-hidden="true" />}
    </span>
  );
}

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

  const [mode, setMode] = useState<Mode>('team');
  const fromTeam = !editing && mode === 'team';

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [profileUrl, setProfileUrl] = useState(user?.profileUrl ?? '');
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

  // "Add from team member"
  const [search, setSearch] = useState('');
  const [members, setMembers] = useState<TeamMemberOption[] | null>(null);
  const [membersError, setMembersError] = useState('');
  const [stale, setStale] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [picked, setPicked] = useState<TeamMemberOption | null>(null);

  const loadMembers = useCallback(async (query: string, refresh = false) => {
    setLoadingMembers(true);
    setMembersError('');

    try {
      const data = await listTeamMembers(query, refresh);

      setMembers(data.rows);
      setStale(data.stale);
    } catch (err) {
      setMembers(null);
      setMembersError(apiError(err, 'Could not load the team members.'));
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  // Load the list when the tab opens, then search as the admin types.
  useEffect(() => {
    if (!fromTeam) return;

    const timer = window.setTimeout(() => void loadMembers(search.trim()), search ? 300 : 0);

    return () => window.clearTimeout(timer);
  }, [fromTeam, search, loadMembers]);

  function pick(member: TeamMemberOption) {
    if (member.existingRole) return;

    setPicked(member);
    setProfileUrl(member.profileUrl);
    setError('');
  }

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

  function switchMode(next: Mode) {
    if (next === mode || saving) return;

    setMode(next);
    setError('');
    // The link of a picked member must not leak into a brand-new user.
    setProfileUrl(next === 'team' ? picked?.profileUrl ?? '' : '');
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    if (fromTeam && !picked) {
      setError('Choose a team member first.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      if (fromTeam && picked) {
        const result = await createClassUserFromTeamMember({
          memberId: picked.id,
          role,
          permissions,
          profileUrl: profileUrl.trim(),
        });

        onCreated(result);
        return;
      }

      if (!editing) {
        const result = await createClassUser({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          role,
          permissions,
          ...(profileUrl.trim() ? { profileUrl: profileUrl.trim() } : {}),
        });

        onCreated(result);
        return;
      }

      await updateClassUser(user.id, {
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        status,
        ...(isStaff ? { role, permissions, profileUrl: profileUrl.trim() } : {}),
      });

      toast.success('User updated');
      onUpdated();
    } catch (err) {
      setError(apiError(err, 'Unable to save this user.'));
      setSaving(false);
    }
  }

  const roleField = (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">Role *</span>
      <select value={role} onChange={(e) => setRole(e.target.value as StaffRole)} className={inputClass}>
        <option value="admin">Admin</option>
        <option value="teacher">Teacher</option>
      </select>
    </label>
  );

  const profileField = (
    <label className="block sm:col-span-2">
      <span className="mb-2 block text-sm font-semibold text-slate-700">User profile (link)</span>
      <input
        type="url"
        maxLength={500}
        value={profileUrl}
        onChange={(e) => setProfileUrl(e.target.value)}
        placeholder="https://researchustad.org/team-members/..."
        className={inputClass}
      />
      <span className="mt-1.5 block text-xs leading-5 text-slate-500">
        Optional. When set, students can click this person&apos;s name in the routine and course pages to open the profile.
      </span>
    </label>
  );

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

        {!editing && (
          <div role="tablist" aria-label="How to create the user" className="grid shrink-0 grid-cols-2 gap-2 border-b border-slate-100 bg-white p-3">
            {(
              [
                ['team', 'Add from team member', FiUsers],
                ['new', 'Create new user', FiUserPlus],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={mode === key}
                onClick={() => switchMode(key)}
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                  mode === key
                    ? 'bg-[#3A5A78] text-white shadow-soft'
                    : 'bg-[#F5F8FB] text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
            {/* ---------- add from a team member ---------- */}
            {fromTeam && (
              <>
                <div>
                  <div className="flex gap-2">
                    <div className="relative min-w-0 flex-1">
                      <FiSearch aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search team members by name, email or designation"
                        aria-label="Search team members"
                        className={`${inputClass} pl-11`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadMembers(search.trim(), true)}
                      disabled={loadingMembers}
                      aria-label="Reload the team list"
                      title="Reload the team list"
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-[#3A5A78]/50 disabled:opacity-60"
                    >
                      <FiRefreshCw className={loadingMembers ? 'animate-spin' : ''} aria-hidden="true" />
                    </button>
                  </div>

                  {stale && (
                    <p className="mt-2 text-xs text-amber-700">
                      The team site could not be reached, so this is an older copy of the list.
                    </p>
                  )}

                  {membersError && (
                    <div role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {membersError}{' '}
                      <button type="button" onClick={() => void loadMembers(search.trim(), true)} className="font-bold underline">
                        Try again
                      </button>{' '}
                      or{' '}
                      <button type="button" onClick={() => switchMode('new')} className="font-bold underline">
                        create a new user
                      </button>
                      .
                    </div>
                  )}

                  {!membersError && (
                    <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1" aria-label="Team members">
                      {!members && loadingMembers && (
                        <li className="flex h-24 items-center justify-center gap-3 text-sm text-slate-500">
                          <FiRefreshCw className="animate-spin text-[#3A5A78]" aria-hidden="true" /> Loading team members...
                        </li>
                      )}

                      {members && members.length === 0 && (
                        <li className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                          No team member found.
                        </li>
                      )}

                      {members?.map((member) => {
                        const selected = picked?.id === member.id;
                        const taken = member.existingRole !== null;

                        return (
                          <li key={member.id}>
                            <button
                              type="button"
                              disabled={taken}
                              aria-pressed={selected}
                              onClick={() => pick(member)}
                              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                                selected
                                  ? 'border-[#3A5A78] bg-[#F5F8FB] ring-2 ring-[#3A5A78]/20'
                                  : 'border-slate-200 bg-white hover:border-[#3A5A78]/40'
                              } disabled:cursor-not-allowed disabled:opacity-60`}
                            >
                              <Avatar member={member} />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-bold text-slate-900">{member.fullName}</span>
                                <span className="block truncate text-xs text-slate-500">
                                  {member.designation ? `${member.designation} · ` : ''}
                                  {member.email}
                                </span>
                              </span>
                              {taken ? (
                                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold capitalize text-slate-600">
                                  Already {member.existingRole?.replace('_', ' ')}
                                </span>
                              ) : selected ? (
                                <FiCheck className="shrink-0 text-[#3A5A78]" aria-label="Selected" />
                              ) : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {picked && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-center gap-3 rounded-xl bg-[#F5F8FB] p-3 sm:col-span-2">
                      <Avatar member={picked} />
                      <div className="min-w-0 text-sm">
                        <p className="truncate font-bold text-[#263D55]">{picked.fullName}</p>
                        <p className="truncate text-xs text-slate-500">
                          {picked.email}
                          {picked.phone ? ` · ${picked.phone}` : ''}
                        </p>
                        <p className="text-xs text-slate-400">Name, email and phone come from the team page.</p>
                      </div>
                    </div>

                    {roleField}
                    {profileField}
                  </div>
                )}
              </>
            )}

            {/* ---------- new user / edit ---------- */}
            {!fromTeam && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Full name *</span>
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
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Email *</span>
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
                  <span className="mb-2 block text-sm font-semibold text-slate-700">Phone</span>
                  <input
                    type="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className={inputClass}
                  />
                </label>

                {isStaff && roleField}

                {editing && (
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">Status</span>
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

                {isStaff && profileField}
              </div>
            )}

            {isStaff && (!fromTeam || picked) && (
              <div className="rounded-2xl border border-slate-200 bg-[#F5F8FB] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#263D55]">Permissions</p>
                    <p className="text-xs text-slate-500">Choose what this {role} can manage.</p>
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
                        <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-[#B07468]">{group}</p>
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
                The login email and a temporary password are emailed to the user. You will also see
                the password once on the next screen. They must change it at the first login.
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
              disabled={saving || (fromTeam && !picked)}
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