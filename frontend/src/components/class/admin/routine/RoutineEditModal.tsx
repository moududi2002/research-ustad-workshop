// frontend/src/components/class/admin/routine/RoutineEditModal.tsx
//
// Time, duration, status and live-class link of one class (Dhaka time).

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import { apiError } from '@/lib/class/classApi';
import { fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import type { SessionStatus } from '@/lib/class/classAcademicApi';
import { saveSchedule, type RoutineRow } from '@/lib/class/classRoutineApi';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../../shared/ModalFrame';

export default function RoutineEditModal({
  row,
  onClose,
  onSaved,
}: {
  row: RoutineRow;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [startsAt, setStartsAt] = useState(toDhakaInput(row.startsAt));
  const [duration, setDuration] = useState(String(row.durationMinutes ?? 90));
  const [status, setStatus] = useState<SessionStatus>(row.status);
  const [url, setUrl] = useState(row.meetingUrl ?? '');
  const [passcode, setPasscode] = useState(row.meetingPasscode ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');

    try {
      await saveSchedule(row.id, {
        startsAt: fromDhakaInput(startsAt),
        durationMinutes: Number(duration) || 90,
        status,
        meetingUrl: url.trim() || null,
        meetingPasscode: passcode.trim() || null,
      });

      toast.success('Routine updated');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the routine.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow="Routine"
      title={row.title}
      onClose={onClose}
      busy={saving}
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label="Save" />}
    >
      <Field label="Date & time (Dhaka, UTC+6)">
        <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputClass} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Duration (minutes)">
          <input type="number" min={10} max={600} value={duration} onChange={(e) => setDuration(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value as SessionStatus)} className={inputClass}>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </Field>
      </div>

      <Field label="Live class link (Zoom / Meet) - https only">
        <input type="url" maxLength={500} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://zoom.us/j/..." className={inputClass} />
      </Field>

      <Field label="Passcode (optional)">
        <input maxLength={100} value={passcode} onChange={(e) => setPasscode(e.target.value)} className={inputClass} />
      </Field>

      <p className="rounded-xl bg-[#F5F8FB] p-3 text-xs leading-5 text-slate-600">
        Students see the link and passcode only from 15 minutes before the class until 1 hour after it ends.
        Teachers of the class always see them.
      </p>

      <FormError message={error} />
    </ModalFrame>
  );
}