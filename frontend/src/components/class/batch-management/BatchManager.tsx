// frontend/src/components/class/batch-management/BatchManager.tsx
//
// Batch Management (Admin / Super Admin with payments.manage). Pick a course,
// then a batch (the newest is selected by default), and manage its course
// page settings, coupons and participants. Replaces /admin/batch-01 and
// /admin/batch-01/participants, which still work.

'use client';

import { useEffect, useMemo, useState } from 'react';
import { FiExternalLink, FiSettings, FiUsers } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { getBatchOptions, type BatchOptions } from '@/lib/class/batchManagementApi';
import { ErrorBox } from '../assess/AssessUi';
import ParticipantsPanel from './ParticipantsPanel';
import SettingsPanel from './SettingsPanel';

type Tab = 'settings' | 'participants';

const selectClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 outline-hidden focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10';

export default function BatchManager() {
  const [options, setOptions] = useState<BatchOptions | null>(null);
  const [error, setError] = useState('');
  const [courseKey, setCourseKey] = useState('');
  const [batchKey, setBatchKey] = useState('');
  const [tab, setTab] = useState<Tab>('participants');

  useEffect(() => {
    getBatchOptions()
      .then((data) => {
        setOptions(data);
        setCourseKey(data.default.course);
        setBatchKey(data.default.batch);
      })
      .catch((err) => setError(apiError(err, 'Unable to load courses and batches.')));
  }, []);

  const course = useMemo(
    () => options?.courses.find((c) => c.key === courseKey),
    [options, courseKey],
  );

  const batch = course?.batches.find((b) => b.key === batchKey);

  function chooseCourse(key: string) {
    const next = options?.courses.find((c) => c.key === key);

    setCourseKey(key);
    // The newest batch of that course.
    setBatchKey(next?.batches[next.batches.length - 1]?.key ?? '');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#263D55]">Batch Management</h1>
        <p className="mt-1 text-sm text-slate-500">
          Course page settings, coupons and participants of each batch.
        </p>
      </div>

      <ErrorBox message={error} />

      {options && (
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Course</span>
            <select className={selectClass} value={courseKey} onChange={(e) => chooseCourse(e.target.value)}>
              {options.courses.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Batch</span>
            <select className={selectClass} value={batchKey} onChange={(e) => setBatchKey(e.target.value)}>
              {[...(course?.batches ?? [])].reverse().map((b, index) => (
                <option key={b.key} value={b.key}>
                  {b.name}
                  {index === 0 ? ' (latest)' : ''}
                </option>
              ))}
            </select>
          </label>

          {batch && (
            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1">
              <a
                href={batch.pageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-[#3A5A78] hover:bg-[#F5F8FB]"
              >
                Course page <FiExternalLink aria-hidden="true" />
              </a>
              <a
                href={batch.registerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-[#3A5A78] hover:bg-[#F5F8FB]"
              >
                Registration <FiExternalLink aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      )}

      {batch && (
        <>
          <div role="tablist" aria-label="Batch sections" className="flex gap-2 border-b border-slate-200">
            {(
              [
                { key: 'participants', label: 'Participants', Icon: FiUsers },
                { key: 'settings', label: 'Settings & Coupons', Icon: FiSettings },
              ] as const
            ).map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition ${
                  tab === key
                    ? 'border-[#3A5A78] text-[#263D55]'
                    : 'border-transparent text-slate-500 hover:text-[#3A5A78]'
                }`}
              >
                <Icon aria-hidden="true" /> {label}
              </button>
            ))}
          </div>

          {tab === 'settings' ? (
            <SettingsPanel key={batch.key} batch={batch} />
          ) : (
            <ParticipantsPanel key={batch.key} batch={batch} />
          )}
        </>
      )}
    </div>
  );
}
