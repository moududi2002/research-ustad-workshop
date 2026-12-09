// frontend/src/components/class/forum/ThreadFormModal.tsx
//
// Start a new thread, or edit one of your own.

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import { apiError } from '@/lib/class/classApi';
import {
  createForumThread,
  editForumThread,
  type ForumThread,
} from '@/lib/class/classCommunityApi';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../shared/ModalFrame';

export default function ThreadFormModal({
  batchId,
  batchCode,
  thread,
  onClose,
  onSaved,
}: {
  batchId: string;
  batchCode: string;
  // null = a new thread.
  thread: ForumThread | null;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const editing = thread !== null;

  const [title, setTitle] = useState(thread?.title ?? '');
  const [body, setBody] = useState(thread?.body ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');

    if (title.trim().length < 3) return setError('The title needs at least 3 characters.');
    if (body.trim().length < 2) return setError('Please write your question or message.');

    setSaving(true);

    try {
      if (thread) {
        await editForumThread(thread.id, { title: title.trim(), body: body.trim() });
        toast.success('Thread updated');
        onSaved(thread.id);
      } else {
        const created = await createForumThread(batchId, { title: title.trim(), body: body.trim() });
        toast.success('Thread posted');
        onSaved(created.id);
      }
    } catch (err) {
      setError(apiError(err, 'Unable to save the thread.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow={`Forum · ${batchCode}`}
      title={editing ? 'Edit thread' : 'New thread'}
      onClose={onClose}
      busy={saving}
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label={editing ? 'Save changes' : 'Post thread'} />}
    >
      <FormError message={error} />

      <Field label="Title">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          placeholder="Short and clear, for example: How do I cite a website?"
          className={inputClass}
          autoFocus
        />
      </Field>

      <Field label="Details">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={5000}
          rows={8}
          placeholder="Explain your question. Everyone in this batch can read it."
          className={`${inputClass} resize-y`}
        />
        <span className="mt-1 block text-right text-xs text-slate-400">{body.length} / 5000</span>
      </Field>
    </ModalFrame>
  );
}