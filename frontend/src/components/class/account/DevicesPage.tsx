// frontend/src/components/class/account/DevicesPage.tsx
//
// "Where am I logged in": every browser / phone with a live login, and a way
// to log the others out (for example a lost phone or a shared computer).

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiLogOut, FiMonitor, FiRefreshCw, FiSmartphone, FiTablet } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { listDevices, revokeDevice, revokeOtherDevices, type Device } from '@/lib/class/classAccountApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { timeAgo } from '../shared/NotificationBell';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';

const ICON = { desktop: FiMonitor, mobile: FiSmartphone, tablet: FiTablet, unknown: FiMonitor } as const;

export default function DevicesPage() {
  const [data, setData] = useState<{ tracked: boolean; rows: Device[] } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [confirmAll, setConfirmAll] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      setData(await listDevices());
    } catch (err) {
      setError(apiError(err, 'Unable to load your devices.'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function end(device: Device) {
    if (busy) return;

    setBusy(device.id);

    try {
      await revokeDevice(device.id);
      toast.success('That device is logged out.');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to log that device out.'));
    } finally {
      setBusy('');
    }
  }

  async function endOthers() {
    if (busy) return;

    setBusy('all');

    try {
      const ended = await revokeOtherDevices();

      toast.success(ended === 1 ? '1 device was logged out.' : `${ended} devices were logged out.`);
      setConfirmAll(false);
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to log the other devices out.'));
    } finally {
      setBusy('');
    }
  }

  const others = data ? data.rows.filter((row) => !row.current) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">My devices</h1>
          <p className="mt-1 text-sm text-slate-500">
            Browsers and phones where your account is logged in. If you do not know one, log it out and change your password.
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
          <FiRefreshCw aria-hidden="true" /> Refresh
        </button>
      </div>

      <ErrorBox message={error} />

      {!data && !error && (
        <div className="flex h-24 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {data && !data.tracked && (
        <p data-testid="not-tracked" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
          You logged in before this page existed, so this browser is not in the list. Log out and log in again to see it here.
        </p>
      )}

      {data && data.rows.length === 0 && <EmptyBox>No devices to show.</EmptyBox>}

      {data && data.rows.length > 0 && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft" data-testid="device-list">
          {data.rows.map((device) => {
            const Icon = ICON[device.kind] ?? FiMonitor;

            return (
              <li key={device.id} data-testid="device-row" className="flex flex-wrap items-center gap-4 px-5 py-4">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg ${device.current ? 'bg-[#263D55] text-white' : 'bg-[#F5F8FB] text-[#3A5A78]'}`}>
                  <Icon aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900">
                    {device.browser} on {device.os}
                    {device.current && (
                      <span className="ml-2 rounded-full bg-emerald-50 px-2.5 py-0.5 align-middle text-[11px] font-bold text-emerald-700">This device</span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    Last used {timeAgo(device.lastSeenAt)} · Logged in {formatDhaka(device.createdAt)}
                    {device.ip ? ` · IP ${device.ip}` : ''}
                  </p>
                </div>

                {!device.current && (
                  <button type="button" onClick={() => void end(device)} disabled={busy !== ''} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-60">
                    <FiLogOut aria-hidden="true" /> {busy === device.id ? 'Logging out...' : 'Log out'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {others.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
          {!confirmAll ? (
            <button type="button" onClick={() => setConfirmAll(true)} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700">
              <FiLogOut aria-hidden="true" /> Log out all other devices
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-slate-700">Log out {others.length} other device(s)? This device stays logged in.</p>
              <button type="button" onClick={() => void endOthers()} disabled={busy !== ''} className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60">
                {busy === 'all' ? 'Logging out...' : 'Yes, log them out'}
              </button>
              <button type="button" onClick={() => setConfirmAll(false)} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">Cancel</button>
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-slate-400">A login lasts 8 hours and at most 10 devices are kept: the one used longest ago is logged out first. Changing your password logs out every other device.</p>
    </div>
  );
}