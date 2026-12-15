// frontend/src/components/class/account/ProfilePage.tsx
//
// "My profile": picture and nickname for everyone. Students also edit their
// own details (StudentDetails); staff details are only shown.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCamera, FiLock, FiRefreshCw, FiTrash2 } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import {
  PROFILE_CHANGED,
  getMyProfile,
  removeAvatar,
  saveNickname,
  squarePicture,
  uploadAvatar,
  type MyProfile,
} from '@/lib/class/classProfileApi';
import { ErrorBox } from '../assess/AssessUi';
import Avatar from '../shared/Avatar';
import { ROLE_LABEL } from '../shared/classRoles';
import StudentDetails from './StudentDetails';

const NICKNAME_OK = /^[\p{L}\p{M}\p{N} .'_-]*$/u;

function tell(detail: { nickname?: string; avatar?: MyProfile['avatar'] }) {
  window.dispatchEvent(new CustomEvent(PROFILE_CHANGED, { detail }));
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className="min-w-0 wrap-break-word text-sm font-semibold text-slate-800">{value || <span className="font-normal text-slate-400">-</span>}</dd>
    </div>
  );
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [error, setError] = useState('');
  const [nick, setNick] = useState('');
  const [savingNick, setSavingNick] = useState(false);
  const [busyPhoto, setBusyPhoto] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setError('');

      const data = await getMyProfile();

      setProfile(data);
      setNick(data.nickname);
    } catch (err) {
      setError(apiError(err, 'Unable to load your profile.'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const nickProblem = nick.length > (profile?.nicknameMax ?? 30)
    ? `At most ${profile?.nicknameMax ?? 30} characters.`
    : !NICKNAME_OK.test(nick)
      ? "Use letters, numbers, spaces and . ' _ - only."
      : '';

  async function submitNick(event: React.FormEvent) {
    event.preventDefault();

    if (!profile || savingNick || nickProblem) return;

    setSavingNick(true);

    try {
      const saved = await saveNickname(nick.trim());

      setProfile({ ...profile, nickname: saved });
      setNick(saved);
      tell({ nickname: saved });
      toast.success(saved ? 'Nickname saved.' : 'Nickname removed.');
    } catch (err) {
      toast.error(apiError(err, 'Unable to save the nickname.'));
    } finally {
      setSavingNick(false);
    }
  }

  async function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];

    event.target.value = '';

    if (!chosen || !profile) return;

    if (!chosen.type.startsWith('image/')) {
      toast.error('Please choose a picture (JPG, PNG or WebP).');
      return;
    }

    if (chosen.size > 15 * 1024 * 1024) {
      toast.error('This picture is too big. Choose one under 15 MB.');
      return;
    }

    setBusyPhoto(true);

    try {
      const avatar = await uploadAvatar(await squarePicture(chosen));

      setProfile({ ...profile, avatar });
      tell({ avatar });
      toast.success('Photo updated.');
    } catch (err) {
      toast.error(apiError(err, 'Unable to upload the photo.'));
    } finally {
      setBusyPhoto(false);
    }
  }

  async function onRemove() {
    if (!profile || busyPhoto) return;

    setBusyPhoto(true);

    try {
      const avatar = await removeAvatar();

      setProfile({ ...profile, avatar });
      tell({ avatar });
      toast.success('Your own photo was removed.');
    } catch (err) {
      toast.error(apiError(err, 'Unable to remove the photo.'));
    } finally {
      setBusyPhoto(false);
    }
  }

  if (!profile) {
    return error ? (
      <ErrorBox message={error} />
    ) : (
      <p className="flex items-center gap-2 text-sm text-slate-500">
        <FiRefreshCw className="animate-spin" aria-hidden="true" /> Loading your profile...
      </p>
    );
  }

  const d = profile.details;
  const student = profile.role === 'student';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#263D55]">My profile</h1>
        <p className="mt-1 text-sm text-slate-500">
          {student
            ? 'Your photo, nickname and details. Keep them up to date: they are used everywhere in Research Ustad.'
            : 'You can set a nickname and change your photo. Everything else is fixed.'}
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <div className="relative">
            <Avatar userId={profile.id} name={d.fullName} avatar={profile.avatar} size={112} className="ring-4! ring-[#F0C9BE]!" />
            {busyPhoto && (
              <span className="absolute inset-0 grid place-items-center rounded-full bg-white/70">
                <FiRefreshCw className="animate-spin text-[#3A5A78]" aria-hidden="true" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-xl font-extrabold text-slate-900">{d.fullName}</p>
            {profile.nickname && <p className="text-sm font-semibold text-[#3A5A78]">“{profile.nickname}”</p>}
            <p className="mt-1 inline-block rounded-full bg-[#F5F8FB] px-3 py-1 text-xs font-bold text-[#3A5A78]">
              {ROLE_LABEL[profile.role]}
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
              <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void onPick(e)} className="sr-only" aria-label="Choose a photo" data-testid="photo-input" />
              <button
                type="button"
                onClick={() => file.current?.click()}
                disabled={busyPhoto}
                className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#263D55] disabled:opacity-60"
              >
                <FiCamera aria-hidden="true" /> Change photo
              </button>
              {profile.avatar?.kind === 'upload' && (
                <button
                  type="button"
                  onClick={() => void onRemove()}
                  disabled={busyPhoto}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  <FiTrash2 aria-hidden="true" /> Remove my photo
                </button>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-400">JPG, PNG or WebP. It is cut to a square automatically.</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-bold text-slate-900">Nickname</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Shown next to your name in messages. Your real name is always shown too.
        </p>
        <form onSubmit={(e) => void submitNick(e)} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1">
            <label className="sr-only" htmlFor="nickname">Nickname</label>
            <input
              id="nickname"
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              maxLength={profile.nicknameMax + 10}
              placeholder="For example: Rahim bhai"
              autoComplete="off"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-hidden focus:border-[#3A5A78] focus:ring-2 focus:ring-[#3A5A78]/20"
            />
            <p className={`mt-1 text-xs ${nickProblem ? 'font-semibold text-red-600' : 'text-slate-400'}`}>
              {nickProblem || `${nick.length}/${profile.nicknameMax}`}
            </p>
          </div>
          <button
            type="submit"
            disabled={savingNick || Boolean(nickProblem) || nick.trim() === profile.nickname}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#263D55] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#3A5A78] disabled:opacity-50"
          >
            {savingNick && <FiRefreshCw className="animate-spin" aria-hidden="true" />} Save
          </button>
        </form>
      </section>

      {student && profile.editable ? (
        <StudentDetails profile={profile} onSaved={load} />
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-2">
            <FiLock aria-hidden="true" className="text-slate-400" />
            <h2 className="font-bold text-slate-900">{student ? 'Registration details' : 'Account details'}</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            These come from {student ? 'your registration' : 'your account'} and cannot be changed here. Please contact the Research Ustad team if something is wrong.
          </p>

          <dl className="mt-3 divide-y divide-slate-100" data-testid="details">
            <Row label="Full name" value={d.fullName} />
            {student && <Row label="Student ID" value={d.studentId} />}
            <Row label="Email" value={d.email} />
            <Row label="Phone" value={d.phone} />
            {student && (
              <>
                <Row label="University" value={d.university} />
                <Row label="Department" value={d.department} />
                <Row label="Academic status" value={d.academicStatus} />
                <Row
                  label="Registrations"
                  value={
                    d.programs.length > 0 && (
                      <span className="flex flex-wrap gap-2">
                        {d.programs.map((p) => (
                          <span key={`${p.key}-${p.registrationId}`} className="rounded-lg bg-[#F5F8FB] px-2.5 py-1 text-xs font-bold text-[#3A5A78]">
                            {p.key} · {p.registrationId}
                          </span>
                        ))}
                      </span>
                    )
                  }
                />
              </>
            )}
            {!student && d.profileUrl && (
              <Row
                label="Public profile"
                value={
                  <a href={d.profileUrl} target="_blank" rel="noopener noreferrer" className="text-[#3A5A78] underline">
                    {d.profileUrl}
                  </a>
                }
              />
            )}
            <Row label="Role" value={ROLE_LABEL[profile.role]} />
            <Row label="Joined" value={formatDhaka(d.joinedAt)} />
          </dl>
        </section>
      )}
    </div>
  );
}