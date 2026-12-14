// frontend/src/components/class/engage/AttendanceSheetModal.tsx
//
// Take or correct the attendance of one class.

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FiCheckCircle, FiRefreshCw } from 'react-icons/fi';

import Avatar from '../shared/Avatar';

import { apiError } from '@/lib/class/classApi';
import {
  ATTENDANCE_LABEL,
  getAttendanceSheet,
  saveAttendance,
  type AttendanceSheet,
  type AttendanceStatus,
} from '@/lib/class/classEngageApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import ModalFrame, { FormButtons, FormError } from '../shared/ModalFrame';

const STATUSES: AttendanceStatus[] = ['present', 'late', 'absent', 'excused'];

const ACTIVE: Record<AttendanceStatus, string> = {
  present: 'bg-emerald-600 text-white',
  late: 'bg-amber-500 text-white',
  absent: 'bg-red-600 text-white',
  excused: 'bg-sky-600 text-white',
};

export default function AttendanceSheetModal({
  sessionId,
  title,
  onClose,
  onSaved,
}: {
  sessionId: string;
  title: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [sheet, setSheet] = useState<AttendanceSheet | null>(null);
  const [marks, setMarks] = useState<Record<string, AttendanceStatus | null>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getAttendanceSheet(sessionId)
      .then((data) => {
        setSheet(data);
        setMarks(Object.fromEntries(data.rows.map((row) => [row.userId, row.status])));
      })
      .catch((err) => setError(apiError(err, 'Unable to load the class.')));
  }, [sessionId]);

  const rows = sheet?.rows ?? [];
  const missing = rows.filter((row) => !marks[row.userId]).length;
  const count = (status: AttendanceStatus) => rows.filter((row) => marks[row.userId] === status).length;

  function setAll(status: AttendanceStatus) {
    setError('');
    setMarks(Object.fromEntries(rows.map((row) => [row.userId, status])));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving || !sheet) return;

    if (missing > 0) {
      setError(`${missing} student(s) are not marked yet.`);
      return;
    }

    setSaving(true);
    setError('');

    try {
      await saveAttendance(
        sessionId,
        rows.map((row) => ({ userId: row.userId, status: marks[row.userId] as AttendanceStatus })),
      );
      toast.success('Attendance saved');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the attendance.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow="Attendance"
      title={title}
      wide
      busy={saving}
      onClose={onClose}
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label="Save attendance" />}
    >
      {!sheet && !error && (
        <div className="flex h-24 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {sheet && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {formatDhaka(sheet.session.startsAt)} · {rows.length} students ·{' '}
              <span className="text-emerald-700">{count('present')} present</span>,{' '}
              <span className="text-amber-700">{count('late')} late</span>,{' '}
              <span className="text-red-700">{count('absent')} absent</span>,{' '}
              <span className="text-sky-700">{count('excused')} excused</span>
            </p>
            <button type="button" onClick={() => setAll('present')} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#3A5A78] hover:bg-slate-50">
              <FiCheckCircle aria-hidden="true" /> Mark everyone present
            </button>
          </div>

          {rows.length === 0 ? (
            <p className="rounded-xl bg-[#F5F8FB] p-6 text-center text-sm text-slate-500">No active students in this batch.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
              {rows.map((row) => (
                <li key={row.userId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      userId={row.userId}
                      name={row.fullName}
                      avatar={row.avatar}
                      size={40}
                    />

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {row.fullName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {row.studentId ?? ''}
                      </p>
                    </div>
                  </div>

                  <div role="radiogroup" aria-label={`Attendance of ${row.fullName}`} className="flex gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
                    {STATUSES.map((status) => {
                      const chosen = marks[row.userId] === status;

                      return (
                        <button
                          key={status}
                          type="button"
                          role="radio"
                          aria-checked={chosen}
                          onClick={() => {
                            setError('');
                            setMarks((current) => ({ ...current, [row.userId]: status }));
                          }}
                          className={`rounded-lg px-3 py-1.5 transition ${chosen ? ACTIVE[status] : 'text-slate-500 hover:bg-white'}`}
                        >
                          {ATTENDANCE_LABEL[status]}
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="text-xs leading-5 text-slate-500">
            Present and Late count as attended. Excused classes are left out of the percentage.
          </p>
        </>
      )}

      <FormError message={error} />
    </ModalFrame>
  );
}