// frontend/src/components/class/engage/NoticeFormModal.tsx

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import { apiError } from '@/lib/class/classApi';
import { saveNotice, type ManagedNotice } from '@/lib/class/classEngageApi';
import { fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../shared/ModalFrame';

export default function NoticeFormModal({
  batchId,
  batchCode,
  notice,
  canWriteGlobal,
  onClose,
  onSaved,
}: {
  batchId: string;
  batchCode: string;
  notice: ManagedNotice | null;
  canWriteGlobal: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = notice !== null;

  const [title, setTitle] = useState(notice?.title ?? '');
  const [body, setBody] = useState(notice?.body ?? '');
  const [pinned, setPinned] = useState(notice?.pinned ?? false);
  const [status, setStatus] = useState<'draft' | 'published'>(notice?.status ?? 'published');
  const [publishAt, setPublishAt] = useState(toDhakaInput(notice?.publishAt));
  const [audience, setAudience] = useState<'batch' | 'all'>('batch');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');

    try {
      await saveNotice(batchId, notice?.id ?? null, {
        title: title.trim(),
        body: body.trim(),
        pinned,
        status,
        publishAt: fromDhakaInput(publishAt),
        ...(editing ? {} : { audience }),
      });

      toast.success(editing ? 'Notice updated' : 'Notice created');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the notice.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow={editing ? 'Edit notice' : 'New notice'}
      title={editing ? notice.title : 'Write a notice'}
      onClose={onClose}
      busy={saving}
      wide
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label={editing ? 'Save changes' : 'Create notice'} />}
    >
      <Field label="Title *">
        <input required minLength={3} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
      </Field>

      <Field label="Notice *">
        <textarea required rows={7} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} className={inputClass} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        {!editing && (
          <Field label="Who will see it">
            <select value={audience} onChange={(e) => setAudience(e.target.value as 'batch' | 'all')} className={inputClass}>
              <option value="batch">Students of {batchCode}</option>
              {canWriteGlobal && <option value="all">Students of every batch</option>}
            </select>
          </Field>
        )}

        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value as 'draft' | 'published')} className={inputClass}>
            <option value="published">Published</option>
            <option value="draft">Draft (students cannot see it)</option>
          </select>
        </Field>

        <Field label="Show from (optional, Dhaka time)">
          <input type="datetime-local" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} className={inputClass} />
        </Field>

        <label className="flex items-center gap-3 self-end rounded-xl bg-[#F5F8FB] p-3 text-sm text-slate-700">
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="h-4 w-4 accent-[#3A5A78]" />
          Pin to the top
        </label>
      </div>

      <FormError message={error} />
    </ModalFrame>
  );
}