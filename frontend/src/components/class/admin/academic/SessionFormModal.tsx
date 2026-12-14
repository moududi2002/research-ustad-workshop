// frontend/src/components/class/admin/academic/SessionFormModal.tsx
//
// A class (one live session) of a batch, inside a module. Times are Dhaka time.

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import Avatar from '../../shared/Avatar';

import { apiError } from '@/lib/class/classApi';
import { fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import {
  saveSession,
  type ModuleRow,
  type SessionRow,
  type SessionStatus,
  type TeacherOption,
} from '@/lib/class/classAcademicApi';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../../shared/ModalFrame';

export default function SessionFormModal({
  batchId,
  modules,
  moduleId,
  session,
  teachers,
  onClose,
  onSaved,
}: {
  batchId: string;
  modules: ModuleRow[];
  // Module the class is added to (new) or currently in (edit).
  moduleId: string;
  session: SessionRow | null;
  teachers: TeacherOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [selectedModule, setSelectedModule] = useState(moduleId);
  const [title, setTitle] = useState(session?.title ?? '');
  const [summary, setSummary] = useState(session?.summary ?? '');
  const [startsAt, setStartsAt] = useState(toDhakaInput(session?.startsAt));
  const [duration, setDuration] = useState(String(session?.durationMinutes ?? 90));
  const [status, setStatus] = useState<SessionStatus>(session?.status ?? 'scheduled');
  const [teacherIds, setTeacherIds] = useState<string[]>(session?.teacherIds ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function toggleTeacher(id: string) {
    setTeacherIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');

    try {
      await saveSession(batchId, session?.id ?? null, {
        moduleId: selectedModule,
        title: title.trim(),
        summary: summary.trim(),
        startsAt: fromDhakaInput(startsAt),
        durationMinutes: Number(duration) || 90,
        teacherIds,
        ...(session ? { status } : {}),
      });

      toast.success(session ? 'Class updated' : 'Class added');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the class.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow={session ? 'Edit class' : 'New class'}
      title={session ? session.title : 'Add a class'}
      onClose={onClose}
      busy={saving}
      wide
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label={session ? 'Save changes' : 'Add class'} />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Class title *" className="sm:col-span-2">
          <input required minLength={2} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Module *">
          <select value={selectedModule} onChange={(e) => setSelectedModule(e.target.value)} className={inputClass}>
            {modules.map((module) => (
              <option key={module.id} value={module.id}>{module.title}</option>
            ))}
          </select>
        </Field>

        {session && (
          <Field label="Status">
            <select value={status} onChange={(e) => setStatus(e.target.value as SessionStatus)} className={inputClass}>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </Field>
        )}

        <Field label="Date & time (Dhaka, UTC+6)">
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Duration (minutes)">
          <input type="number" min={10} max={600} value={duration} onChange={(e) => setDuration(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Summary" className="sm:col-span-2">
          <textarea rows={3} maxLength={1000} value={summary} onChange={(e) => setSummary(e.target.value)} className={inputClass} />
        </Field>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Teachers for this class</p>
        {teachers.length === 0 ? (
          <p className="rounded-xl bg-[#F5F8FB] p-4 text-xs text-slate-500">No Teacher accounts yet.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {teachers.map((teacher) => (
              <label key={teacher.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm">
                <input type="checkbox" checked={teacherIds.includes(teacher.id)} onChange={() => toggleTeacher(teacher.id)} className="h-4 w-4 accent-[#3A5A78]" />
                <span className="min-w-0 truncate font-semibold text-slate-800">
                  <div className="flex items-center gap-2">
                    <Avatar
                      userId={teacher.id}
                      name={teacher.fullName}
                      avatar={teacher.avatar}
                      size={38}
                    />
                    <span>{teacher.fullName}</span>
                  </div>
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      <FormError message={error} />
    </ModalFrame>
  );
}