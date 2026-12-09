// frontend/src/components/class/admin/academic/CourseFormModal.tsx

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import { apiError } from '@/lib/class/classApi';
import { saveCourse, type CourseRow, type CourseStatus } from '@/lib/class/classAcademicApi';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../../shared/ModalFrame';

export default function CourseFormModal({
  course,
  onClose,
  onSaved,
}: {
  course: CourseRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(course?.title ?? '');
  const [summary, setSummary] = useState(course?.summary ?? '');
  const [description, setDescription] = useState(course?.description ?? '');
  const [status, setStatus] = useState<CourseStatus>(course?.status ?? 'draft');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');

    try {
      await saveCourse(course?.id ?? null, {
        title: title.trim(),
        summary: summary.trim(),
        description: description.trim(),
        status,
      });

      toast.success(course ? 'Course updated' : 'Course created');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the course.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow={course ? 'Edit course' : 'New course'}
      title={course ? course.title : 'Create a course'}
      onClose={onClose}
      busy={saving}
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label={course ? 'Save changes' : 'Create course'} />}
    >
      <Field label="Course title *">
        <input required minLength={3} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
      </Field>

      <Field label="Short summary">
        <input maxLength={300} value={summary} onChange={(e) => setSummary(e.target.value)} className={inputClass} />
      </Field>

      <Field label="Description">
        <textarea rows={4} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
      </Field>

      <Field label="Status">
        <select value={status} onChange={(e) => setStatus(e.target.value as CourseStatus)} className={inputClass}>
          <option value="draft">Draft (hidden from students)</option>
          <option value="published">Published (visible to enrolled students)</option>
          <option value="archived">Archived (hidden)</option>
        </select>
      </Field>

      <FormError message={error} />
    </ModalFrame>
  );
}