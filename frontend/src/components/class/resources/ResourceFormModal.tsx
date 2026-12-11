// frontend/src/components/class/resources/ResourceFormModal.tsx
//
// Add / edit a resource: YouTube video (unlisted), link, note, or an
// uploaded file.

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';

import { apiError } from '@/lib/class/classApi';
import { fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import {
  saveResource,
  type ManagedResource,
  type ResourceAudience,
  type ResourceStatus,
  type ResourceType,
} from '@/lib/class/classRoutineApi';
import { useClassUser } from '../shared/ClassGuard';
import FileUploader from '../shared/FileUploader';
import type { FileInfo } from '@/lib/class/classFilesApi';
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
  const user = useClassUser();
  // Admin / Super Admin: may add a note for the teachers; a teacher must pick one of his classes.
  const isAdmin = user.role === 'admin' || user.role === 'super_admin';

  const [type, setType] = useState<ResourceType>(resource?.type ?? 'youtube');
  const [title, setTitle] = useState(resource?.title ?? '');
  const [description, setDescription] = useState(resource?.description ?? '');
  const [url, setUrl] = useState(
    resource?.type === 'youtube' && resource.videoId
      ? `https://youtu.be/${resource.videoId}`
      : resource?.url ?? '',
  );
  const [body, setBody] = useState(resource?.body ?? '');
  // The file of this resource; a new upload replaces it when saved.
  const [file, setFile] = useState<FileInfo | null>(resource?.file ?? null);
  const [sessionId, setSessionId] = useState(resource?.sessionId ?? (isAdmin ? '' : sessions[0]?.id ?? ''));
  const [instruction, setInstruction] = useState<FileInfo | null>(resource?.instruction ?? null);
  const [status, setStatus] = useState<ResourceStatus>(resource?.status ?? 'draft');
  const [audience, setAudience] = useState<ResourceAudience>(resource?.audience ?? 'all');
  const [presentation, setPresentation] = useState(resource?.isPresentation ?? false);
  const [releaseAt, setReleaseAt] = useState(toDhakaInput(resource?.releaseAt));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    if (type === 'file' && !file) {
      setError('Upload the file first.');
      return;
    }

    if (!isAdmin && !sessionId) {
      setError('Select the class this resource is for.');
      return;
    }

    if (instruction && !sessionId) {
      setError('Select a class first: the teacher instruction belongs to one class.');
      return;
    }

    if (presentation && (!sessionId || (type !== 'link' && type !== 'file'))) {
      setError('The class presentation needs a class and must be a link or a file.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await saveResource(batchId, resource?.id ?? null, {
        type,
        title: title.trim(),
        description: description.trim(),
        ...(type === 'note'
          ? { body: body.trim() }
          : type === 'file'
            ? // Only a new upload is sent; the old file stays when nothing changed.
              file && file.id !== resource?.file?.id
              ? { fileId: file.id }
              : {}
            : type === 'mux'
              ? {}
              : { url: url.trim() }),
        sessionId: sessionId || null,
        // Only an Admin sends this; only a change is sent.
        ...(isAdmin && (instruction?.id ?? null) !== (resource?.instruction?.id ?? null)
          ? { instructionFileId: instruction?.id ?? null }
          : {}),
        status,
        // "Who can see it" counts only for a published resource.
        ...(status === 'published' && !presentation ? { audience } : {}),
        ...(isAdmin && presentation !== (resource?.isPresentation ?? false) ? { isPresentation: presentation } : {}),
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
            <option value="file">File (PDF, slides, images, zip...)</option>
            {type === 'mux' && <option value="mux">Video (Mux, private)</option>}
          </select>
        </Field>

        <Field label={isAdmin ? 'Attach to a class (optional)' : 'Your class *'}>
          <select required={!isAdmin} value={sessionId} onChange={(e) => setSessionId(e.target.value)} className={inputClass}>
            {isAdmin && <option value="">Whole course (not a class)</option>}
            {!isAdmin && sessions.length === 0 && <option value="">You teach no class in this batch</option>}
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

      {type === 'file' && (
        <div>
          <span className="mb-2 block text-sm font-semibold text-slate-700">File *</span>
          <FileUploader
            purpose="resource"
            context={{ batchId }}
            value={file}
            onChange={setFile}
            label="Choose a file"
          />
          <p className="mt-2 rounded-xl bg-[#F5F8FB] p-3 text-xs leading-5 text-slate-600">
            Files are private: only you, the teachers of this batch and the enrolled students (once the
            resource is published) can download them. Every file is checked before it is saved.
          </p>
        </div>
      )}

      {type === 'note' && (
        <Field label="Note *">
          <textarea required rows={6} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} className={inputClass} />
        </Field>
      )}

      {isAdmin && (
        <div data-testid="instruction-box" className="rounded-xl border border-[#D79A89]/50 bg-[#FBF3F0] p-4">
          <span className="mb-1 block text-sm font-bold text-[#263D55]">Teacher instruction (optional)</span>
          <p className="mb-3 text-xs leading-5 text-slate-600">
            A .md or .pdf note for the teachers of the selected class only (how to use this resource, what
            to say). <strong>Students never see it.</strong> Teachers of other classes do not see it either.
          </p>
          {sessionId ? (
            <FileUploader
              purpose="resource_instruction"
              context={{ batchId }}
              value={instruction}
              onChange={setInstruction}
              label="Choose a .md or .pdf file"
            />
          ) : (
            <p className="text-xs font-semibold text-slate-500">Select a class above to add an instruction.</p>
          )}
        </div>
      )}

      {isAdmin && (type === 'link' || type === 'file') && (
        <label data-testid="presentation-box" className={`flex items-start gap-3 rounded-xl border p-4 ${presentation ? 'border-[#3A5A78] bg-[#F5F8FB]' : 'border-slate-200'} ${sessionId ? 'cursor-pointer' : 'opacity-60'}`}>
          <input
            type="checkbox"
            disabled={!sessionId}
            checked={presentation}
            onChange={(e) => setPresentation(e.target.checked)}
            className="mt-1 h-4 w-4"
          />
          <span className="text-sm">
            <span className="block font-bold text-[#263D55]">Presentation Kit for the class teacher</span>
            <span className="mt-0.5 block text-xs leading-5 text-slate-600">
              The slides link or file the teacher of this class will present from. It appears in the
              teacher&apos;s account only, the teacher cannot change it, and students never see it.
              {!sessionId && ' Select a class first.'}
            </span>
          </span>
        </label>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value as ResourceStatus)} className={inputClass}>
            <option value="draft">Draft (students cannot see it)</option>
            <option value="published">Published</option>
          </select>
        </Field>

        {status === 'published' && !presentation && (
          <Field label="Who can see it">
            <select data-testid="audience-select" value={audience} onChange={(e) => setAudience(e.target.value as ResourceAudience)} className={inputClass}>
              <option value="all">Students and teachers</option>
              <option value="students">Students only</option>
              <option value="teachers">Teachers only</option>
            </select>
          </Field>
        )}

        <Field label="Show to students from (optional, Dhaka time)">
          <input type="datetime-local" value={releaseAt} onChange={(e) => setReleaseAt(e.target.value)} className={inputClass} />
        </Field>
      </div>

      <FormError message={error} />
    </ModalFrame>
  );
}