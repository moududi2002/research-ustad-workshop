// frontend/src/components/class/assess/AssignmentFormModal.tsx

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import { apiError } from '@/lib/class/classApi';
import {
  ASSIGNMENT_TYPES,
  saveAssignment,
  type AssignmentType,
  type ManagedAssignment,
  type PublishStatus,
} from '@/lib/class/classAssessApi';
import { fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../shared/ModalFrame';

export default function AssignmentFormModal({
  batchId,
  assignment,
  onClose,
  onSaved,
}: {
  batchId: string;
  assignment: ManagedAssignment | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = assignment !== null;

  const [title, setTitle] = useState(assignment?.title ?? '');
  const [instructions, setInstructions] = useState(assignment?.instructions ?? '');
  const [dueAt, setDueAt] = useState(toDhakaInput(assignment?.dueAt));
  const [maxMarks, setMaxMarks] = useState(String(assignment?.maxMarks ?? 10));
  const [allowLate, setAllowLate] = useState(assignment?.allowLate ?? false);
  const [type, setType] = useState<AssignmentType>(assignment?.type ?? 'any');
  const [maxAttempts, setMaxAttempts] = useState(String(assignment?.maxAttempts ?? 0));
  const [status, setStatus] = useState<PublishStatus>(assignment?.status ?? 'draft');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    const due = fromDhakaInput(dueAt);

    if (!due) {
      setError('Choose the due date and time.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await saveAssignment(batchId, assignment?.id ?? null, {
        title: title.trim(),
        instructions: instructions.trim(),
        dueAt: due,
        maxMarks: Number(maxMarks),
        allowLate,
        // The type is locked once students have submitted.
        ...(assignment && assignment.submissionCount > 0 ? {} : { type }),
        maxAttempts: Number(maxAttempts),
        status,
      });

      toast.success(editing ? 'Assignment updated' : 'Assignment created');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the assignment.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow={editing ? 'Edit assignment' : 'New assignment'}
      title={editing ? assignment.title : 'Create an assignment'}
      onClose={onClose}
      busy={saving}
      wide
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label={editing ? 'Save changes' : 'Create assignment'} />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title *" className="sm:col-span-2">
          <input required minLength={3} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Instructions" className="sm:col-span-2">
          <textarea rows={5} maxLength={5000} value={instructions} onChange={(e) => setInstructions(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Due (Dhaka time) *">
          <input required type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Full marks *">
          <input required type="number" min={1} max={1000} value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} className={inputClass} />
        </Field>

        <Field label="What students hand in">
          <select
            value={type}
            disabled={editing && assignment.submissionCount > 0}
            onChange={(e) => setType(e.target.value as AssignmentType)}
            className={inputClass}
          >
            {ASSIGNMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-slate-500">
            {editing && assignment.submissionCount > 0
              ? 'Locked — students have already submitted.'
              : ASSIGNMENT_TYPES.find((t) => t.value === type)?.hint}
          </span>
        </Field>

        <Field label="Attempts allowed">
          <select value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} className={inputClass}>
            <option value="0">Unlimited (until graded)</option>
            {[1, 2, 3, 5, 10].map((n) => (
              <option key={n} value={n}>{n === 1 ? '1 attempt (no resubmission)' : `${n} attempts`}</option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-slate-500">
            Every version a student sends counts as one attempt. Graded work is final.
          </span>
        </Field>

        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value as PublishStatus)} className={inputClass}>
            <option value="draft">Draft (students cannot see it)</option>
            <option value="published">Published</option>
          </select>
        </Field>

        <label className="flex items-start gap-3 self-end rounded-xl bg-[#F5F8FB] p-3 text-sm text-slate-700">
          <input type="checkbox" checked={allowLate} onChange={(e) => setAllowLate(e.target.checked)} className="mt-1 h-4 w-4 accent-[#3A5A78]" />
          <span>
            Accept late submissions
            <span className="block text-xs text-slate-500">Late work is marked &quot;late&quot; for you.</span>
          </span>
        </label>
      </div>

      <p className="rounded-xl bg-[#F5F8FB] p-3 text-xs leading-5 text-slate-600">
        Older versions are kept for you to compare. From the submissions list you can send work back with a note; the student gets one more attempt if the limit was used.
      </p>

      <FormError message={error} />
    </ModalFrame>
  );
}