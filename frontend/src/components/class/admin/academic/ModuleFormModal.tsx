// frontend/src/components/class/admin/academic/ModuleFormModal.tsx

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import { apiError } from '@/lib/class/classApi';
import { saveModule, type ModuleRow } from '@/lib/class/classAcademicApi';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../../shared/ModalFrame';

export default function ModuleFormModal({
  courseId,
  module,
  onClose,
  onSaved,
}: {
  courseId: string;
  module: ModuleRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(module?.title ?? '');
  const [summary, setSummary] = useState(module?.summary ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');

    try {
      await saveModule(courseId, module?.id ?? null, {
        title: title.trim(),
        summary: summary.trim(),
      });

      toast.success(module ? 'Module updated' : 'Module added');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the module.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow={module ? 'Edit module' : 'New module'}
      title={module ? module.title : 'Add a module'}
      onClose={onClose}
      busy={saving}
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label={module ? 'Save changes' : 'Add module'} />}
    >
      <p className="rounded-xl bg-[#F5F8FB] p-3 text-xs leading-5 text-slate-600">
        Modules belong to the course, so every batch of this course shares them.
      </p>

      <Field label="Module title *">
        <input required minLength={2} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
      </Field>

      <Field label="Summary">
        <textarea rows={3} maxLength={1000} value={summary} onChange={(e) => setSummary(e.target.value)} className={inputClass} />
      </Field>

      <FormError message={error} />
    </ModalFrame>
  );
}