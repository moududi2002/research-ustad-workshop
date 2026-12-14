// frontend/src/components/class/student/StudentNotices.tsx
//
// Notices for the student's batches.

'use client';

import { useEffect, useState } from 'react';
import { FiBell, FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { getMyNotices, type StudentNotice } from '@/lib/class/classEngageApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import ClassShell from '../shared/ClassShell';
import { STUDENT_NAV } from './studentNav';
import Avatar from '../shared/Avatar';

export default function StudentNotices() {
  const [rows, setRows] = useState<StudentNotice[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyNotices()
      .then(setRows)
      .catch((err) => setError(apiError(err, 'Unable to load the notices.')));
  }, []);

  return (
    <ClassShell nav={STUDENT_NAV}>
      <h1 className="mb-5 font-display text-2xl font-extrabold text-[#263D55]">Notices</h1>

      <ErrorBox message={error} />

      {!rows && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {rows && rows.length === 0 && <EmptyBox>No notices right now.</EmptyBox>}

      {rows && rows.length > 0 && (
        <ul className="space-y-4">
          {rows.map((notice) => (
            <li key={notice.id} className={`rounded-2xl border bg-white p-6 shadow-soft ${notice.pinned ? 'border-[#C99589]' : 'border-slate-200'}`}>
              <div className="flex items-start gap-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#3A5A78]">
                  <FiBell aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-extrabold text-[#263D55]">{notice.title}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {notice.pinned && <span className="rounded-full bg-rose-50 px-3 py-1 font-bold text-[#B07468]">Pinned</span>}
                    <span>{notice.batchCode ?? 'All batches'}</span>
                    <span className="inline-flex items-center gap-1.5">
                      · <Avatar userId={notice.byId ?? ''} name={notice.by} avatar={notice.byAvatar ?? null} size={20} /> {notice.by}
                    </span>
                    <span>· {formatDhaka(notice.at)}</span>
                  </p>
                  <p className="mt-3 whitespace-pre-line wrap-break-word text-sm leading-7 text-slate-700">{notice.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </ClassShell>
  );
}