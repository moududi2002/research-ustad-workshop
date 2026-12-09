// frontend/src/components/class/resources/ResourceFormModal.tsx
//
// Add / edit a resource: YouTube video (unlisted), link, or note.

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import { apiError } from '@/lib/class/classApi';
import { fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import {
  saveResource,
  type ManagedResource,
  type ResourceStatus,
  type ResourceType,
} from '@/lib/class/classRoutineApi';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../shared/ModalFrame';

export default function ResourceFormModal({
  batchId,
  sessions,
  resource,
  onClose,
  onSaved,
}: {
  batchId: string;
  sessions: { id: string; title: string }[];
  resource: ManagedResource | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = resource !== null;

  const [type, setType] = useState<ResourceType>(resource?.type ?? 'youtube');
  const [title, setTitle] = useState(resource?.title ?? '');
  const [description, setDescription] = useState(resource?.description ?? '');
  const [url, setUrl] = useState(
    resource?.type === 'youtube' && resource.videoId
      ? `https://youtu.be/${resource.videoId}`
      : resource?.url ?? '',
  );
  const [body, setBody] = useState(resource?.body ?? '');
  const [sessionId, setSessionId] = useState(resource?.sessionId ?? '');
  const [status, setStatus] = useState<ResourceStatus>(resource?.status ?? 'draft');
  const [releaseAt, setReleaseAt] = useState(toDhakaInput(resource?.releaseAt));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');

    try {
      await saveResource(batchId, resource?.id ?? null, {
        type,
        title: title.trim(),
        description: description.trim(),
        ...(type === 'note' ? { body: body.trim() } : { url: url.trim() }),
        sessionId: sessionId || null,
        status,
        releaseAt: fromDhakaInput(releaseAt),
      });

      toast.success(editing ? 'Resource updated' : 'Resource added');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the resource.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow={editing ? 'Edit resource' : 'New resource'}
      title={editing ? resource.title : 'Add a resource'}
      onClose={onClose}
      busy={saving}
      wide
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label={editing ? 'Save changes' : 'Add resource'} />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type">
          <select value={type} disabled={editing} onChange={(e) => setType(e.target.value as ResourceType)} className={inputClass}>
            <option value="youtube">YouTube video (unlisted)</option>
            <option value="link">Link (Drive, Docs, article...)</option>
            <option value="note">Note (text)</option>
          </select>
        </Field>

        <Field label="Attach to a class (optional)">
          <select value={sessionId} onChange={(e) => setSessionId(e.target.value)} className={inputClass}>
            <option value="">Whole course (not a class)</option>
            {sessions.map((session) => (
              <option key={session.id} value={session.id}>{session.title}</option>
            ))}
          </select>
        </Field>

        <Field label="Title *" className="sm:col-span-2">
          <input required minLength={3} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Short description" className="sm:col-span-2">
          <input maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </Field>
      </div>

      {type === 'youtube' && (
        <div>
          <Field label="YouTube link or video id *">
            <input required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://youtu.be/xxxxxxxxxxx" className={inputClass} />
          </Field>
          <p className="mt-2 rounded-xl bg-[#F5F8FB] p-3 text-xs leading-5 text-slate-600">
            Upload the video to YouTube as <strong>Unlisted</strong>. A <em>Private</em> video cannot be played
            inside the site. Students see it only after they log in, with their name and Student ID shown on
            the video. (An unlisted link can still be copied by someone who has it, so no setting is a full
            protection against sharing.)
          </p>
        </div>
      )}

      {type === 'link' && (
        <Field label="Link (https) *">
          <input required type="url" maxLength={500} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className={inputClass} />
        </Field>
      )}

      {type === 'note' && (
        <Field label="Note *">
          <textarea required rows={6} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} className={inputClass} />
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value as ResourceStatus)} className={inputClass}>
            <option value="draft">Draft (students cannot see it)</option>
            <option value="published">Published</option>
          </select>
        </Field>

        <Field label="Show to students from (optional, Dhaka time)">
          <input type="datetime-local" value={releaseAt} onChange={(e) => setReleaseAt(e.target.value)} className={inputClass} />
        </Field>
      </div>

      <FormError message={error} />
    </ModalFrame>
  );
}