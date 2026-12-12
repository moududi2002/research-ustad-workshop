// frontend/src/components/class/backup/BackupManager.tsx
//
// Super Admin: make, check, download and delete backups of the LMS data.
// Restoring is done on the server (see the step guide), never from here.

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheckCircle, FiDatabase, FiDownload, FiRefreshCw, FiShield, FiTrash2, FiXCircle } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  backupFileName,
  createBackup,
  deleteBackup,
  fetchBackupFile,
  getBackups,
  verifyBackup,
  type BackupStatus,
  type BackupVerify,
} from '@/lib/class/classBackupApi';
import { saveBlob } from '@/lib/class/classCertificateApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import { Stat } from '../reports/ReportCharts';

const sizeText = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const ageText = (iso: string) => {
  const hours = Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000);

  if (hours < 1) return 'less than an hour ago';
  if (hours < 48) return `${hours} hour${hours === 1 ? '' : 's'} ago`;

  return `${Math.floor(hours / 24)} days ago`;
};

const STALE_HOURS = 48;

export default function BackupManager() {
  const [status, setStatus] = useState<BackupStatus | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [checks, setChecks] = useState<Record<string, BackupVerify>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setStatus(await getBackups());
    } catch (err) {
      setError(apiError(err, 'Unable to load backups.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create() {
    setCreating(true);

    try {
      await createBackup();
      toast.success('Backup created. Download a copy and keep it outside the server.');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to create the backup.'));
    } finally {
      setCreating(false);
    }
  }

  async function check(id: string) {
    setBusyId(id);

    try {
      setChecks((c) => ({ ...c, [id]: { ok: false, reason: '' } }));
      const result = await verifyBackup(id);
      setChecks((c) => ({ ...c, [id]: result }));
    } catch (err) {
      setChecks((c) => {
        const next = { ...c };
        delete next[id];
        return next;
      });
      toast.error(apiError(err, 'Unable to check the backup.'));
    } finally {
      setBusyId('');
    }
  }

  async function download(id: string) {
    setBusyId(id);

    try {
      saveBlob(await fetchBackupFile(id), backupFileName(id));
    } catch (err) {
      toast.error(apiError(err, 'Unable to download the backup.'));
    } finally {
      setBusyId('');
    }
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this backup from the server? This cannot be undone.')) return;

    setBusyId(id);

    try {
      await deleteBackup(id);
      toast.success('Backup deleted.');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the backup.'));
    } finally {
      setBusyId('');
    }
  }

  const latest = status?.rows[0];
  const stale = !!status && status.configured && (!latest || Date.now() - new Date(latest.createdAt).getTime() > STALE_HOURS * 3_600_000);
  const totalSize = status ? status.rows.reduce((sum, r) => sum + r.size, 0) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Backup</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            A safe copy of all LMS data: accounts, courses, batches, enrollments, results, attendance, notices, forum, certificates and the activity log.
          </p>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={() => void create()}
            disabled={creating || !status?.configured}
            className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-5 py-3 text-sm font-bold text-white hover:bg-[#3A5A78] disabled:opacity-50"
          >
            <FiDatabase aria-hidden="true" /> {creating ? 'Creating...' : 'Create backup now'}
          </button>
        </div>
      </div>

      <ErrorBox message={error} />

      {status && !status.configured && (
        <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="font-bold">Backups are not set up yet.</p>
          <p className="mt-1">
            Every backup is encrypted. Add a secret key to the server <code className="rounded-sm bg-white px-1.5 py-0.5 font-mono text-xs">.env</code> file and restart the server:
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-white p-3 font-mono text-xs text-slate-800">CLASS_BACKUP_KEY=choose-a-long-random-secret-of-20+-characters</pre>
          <p className="mt-3">
            Keep this key somewhere safe (not only on the server). Without it a backup cannot be opened.
          </p>
        </div>
      )}

      {stale && (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {latest ? `The last backup is ${ageText(latest.createdAt)}.` : 'There is no backup yet.'} Create one now, or turn on the automatic backup.
        </p>
      )}

      {status?.lastAutoError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          The last automatic backup failed ({formatDhaka(status.lastAutoError.at)}): {status.lastAutoError.message}
        </p>
      )}

      {status && (
        <section className="grid gap-4 sm:grid-cols-3" aria-label="Summary">
          <Stat
            label="Latest backup"
            value={latest ? ageText(latest.createdAt) : 'None yet'}
            hint={latest ? formatDhaka(latest.createdAt) : 'Create the first one above'}
            tone={latest && !stale ? 'good' : 'warn'}
          />
          <Stat
            label="Automatic backup"
            value={status.auto.enabled ? 'On' : 'Off'}
            hint={status.auto.enabled ? `Every ${status.auto.everyHours} hours, keeps the newest ${status.auto.keep}` : 'Set CLASS_BACKUP_AUTO=true in .env to turn it on'}
            tone={status.auto.enabled ? 'good' : 'normal'}
          />
          <Stat label="Stored on the server" value={status.rows.length} hint={`${sizeText(totalSize)} in total`} />
        </section>
      )}

      {status && status.rows.length === 0 && <EmptyBox>No backups yet.</EmptyBox>}

      {status && status.rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F5F8FB] text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Created</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Records</th>
                <th className="px-5 py-3">Size</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {status.rows.map((row) => {
                const result = checks[row.id];

                return (
                  <tr key={row.id}>
                    <td className="px-5 py-4 align-top">
                      <p className="font-semibold text-slate-800">{formatDhaka(row.createdAt)}</p>
                      <p className="font-mono text-xs text-slate-400">{row.id}</p>
                      {result && result.reason !== '' && (
                        <p className={`mt-2 flex items-start gap-1.5 text-xs font-semibold ${result.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                          {result.ok ? <FiCheckCircle className="mt-0.5 shrink-0" aria-hidden="true" /> : <FiXCircle className="mt-0.5 shrink-0" aria-hidden="true" />}
                          {result.ok ? `Checked: ${result.docs} records in ${result.collections} collections, file is whole.` : result.reason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 align-top">
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${row.kind === 'auto' ? 'bg-sky-50 text-sky-700' : 'bg-indigo-50 text-indigo-700'}`}>
                        {row.kind === 'auto' ? 'Automatic' : 'Manual'}
                      </span>
                      <p className="mt-1 text-xs text-slate-500">{row.createdByName}</p>
                    </td>
                    <td className="px-5 py-4 align-top text-slate-700">{row.docs.toLocaleString('en-US')}</td>
                    <td className="px-5 py-4 align-top text-slate-700">{sizeText(row.size)}</td>
                    <td className="px-5 py-4 align-top">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button type="button" onClick={() => void check(row.id)} disabled={busyId === row.id} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                          <FiShield aria-hidden="true" /> Check
                        </button>
                        <button type="button" onClick={() => void download(row.id)} disabled={busyId === row.id} className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A5A78] px-3 py-1.5 text-xs font-bold text-[#3A5A78] hover:bg-[#F5F8FB] disabled:opacity-50">
                          <FiDownload aria-hidden="true" /> Download
                        </button>
                        <button type="button" onClick={() => void remove(row.id)} disabled={busyId === row.id} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">
                          <FiTrash2 aria-hidden="true" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {status && (
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
            <h2 className="font-display text-base font-extrabold text-[#263D55]">Keep in mind</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
              <li>Backups are stored on the server itself. Download one regularly and keep it somewhere else too (your computer, a drive).</li>
              <li>The file is encrypted with <strong>CLASS_BACKUP_KEY</strong>. Keep that key safe: without it the file cannot be opened.</li>
              <li>Restoring is done on the server with a command, so nobody can overwrite live data by a click. The step guide explains it.</li>
              <li>Batch-01 registrations and payments, and the old workshop certificates, are not in this backup. Back those databases up separately.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
            <h2 className="font-display text-base font-extrabold text-[#263D55]">What is inside</h2>
            <p className="mt-3 flex flex-wrap gap-2">
              {status.includes.map((name) => (
                <span key={name} className="rounded-full bg-[#F5F8FB] px-3 py-1 font-mono text-xs text-slate-600">
                  {name.replace(/^class_/, '')}
                </span>
              ))}
            </p>
            <p className="mt-3 text-xs text-slate-500">Login codes and password-reset links are left out on purpose: they expire in minutes.</p>
          </div>
        </section>
      )}
    </div>
  );
}