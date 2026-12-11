// frontend/src/components/class/resources/VideoUploadModal.tsx
//
// Admin / Super Admin: upload a class video straight to Mux (it does not pass
// through our server) and add it to the batch as a private resource.

'use client';

import { useRef, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FiUploadCloud, FiX } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatBytes } from '@/lib/class/classFilesApi';
import { fromDhakaInput } from '@/lib/class/dhakaTime';
import { deleteResource, startVideoUpload, type ResourceStatus } from '@/lib/class/classRoutineApi';
import ModalFrame, { Field, FormError, inputClass } from '../shared/ModalFrame';

const VIDEO_EXT = /\.(mp4|mov|m4v|mkv|webm|avi|mpg|mpeg|ts|3gp)$/i;

// The upload object of @mux/upchunk (only what is used here).
interface Upload {
  abort: () => void;
  on: (event: string, handler: (event: { detail: any }) => void) => void;
}

export default function VideoUploadModal({
  batchId,
  sessions,
  onClose,
  onDone,
}: {
  batchId: string;
  sessions: { id: string; title: string }[];
  onClose: () => void;
  // The video is on its way: the list shows "Processing" and refreshes itself.
  onDone: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [status, setStatus] = useState<ResourceStatus>('draft');
  const [releaseAt, setReleaseAt] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<'form' | 'starting' | 'uploading'>('form');
  const [percent, setPercent] = useState(0);
  const [error, setError] = useState('');

  const upload = useRef<Upload | null>(null);
  const resourceId = useRef<string | null>(null);
  const cancelled = useRef(false);

  const busy = stage !== 'form';

  function pick(next: File | null) {
    setError('');

    if (next && !(next.type.startsWith('video/') || VIDEO_EXT.test(next.name))) {
      setError('Choose a video file (mp4, mov, mkv, webm...).');
      setFile(null);
      return;
    }

    setFile(next);

    if (next && !title.trim()) {
      setTitle(next.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 150));
    }
  }

  // A half made resource is removed again, so no empty "Uploading" row stays.
  async function cleanup() {
    const id = resourceId.current;
    resourceId.current = null;

    if (id) {
      try {
        await deleteResource(id);
      } catch {
        // Stays as "Uploading" in the list; it can be deleted from there.
      }
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (busy) return;

    if (!file) {
      setError('Choose the video file first.');
      return;
    }

    cancelled.current = false;
    setError('');
    setStage('starting');

    try {
      const started = await startVideoUpload(batchId, {
        title: title.trim(),
        description: description.trim(),
        sessionId: sessionId || null,
        status,
        releaseAt: fromDhakaInput(releaseAt),
      });

      resourceId.current = started.resource.id;

      const { UpChunk } = await import('@mux/upchunk');

      setStage('uploading');
      setPercent(0);

      const task: Upload = UpChunk.createUpload({
        endpoint: started.upload.url,
        file,
        chunkSize: 16384, // KB
        dynamicChunkSize: true,
      }) as unknown as Upload;

      upload.current = task;

      task.on('progress', (e) => setPercent(Math.min(100, Math.round(e.detail))));

      task.on('error', async (e) => {
        if (cancelled.current) return;

        await cleanup();
        setStage('form');
        setError(`Upload failed: ${e.detail?.message ?? 'network problem'}. Please try again.`);
      });

      task.on('success', () => {
        resourceId.current = null;
        toast.success('Uploaded. Mux is preparing the video...');
        onDone();
      });
    } catch (err) {
      await cleanup();
      setStage('form');
      setError(apiError(err, 'Unable to start the upload.'));
    }
  }

  async function cancel() {
    if (stage === 'uploading') {
      if (!window.confirm('Stop the upload?')) return;

      cancelled.current = true;
      upload.current?.abort();
      await cleanup();
      setStage('form');
      setPercent(0);
      return;
    }

    if (!busy) onClose();
  }

  return (
    <ModalFrame
      eyebrow="Private video"
      title="Upload a video to Mux"
      onClose={onClose}
      busy={busy}
      wide
      onSubmit={submit}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => void cancel()}
            disabled={stage === 'starting'}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {stage === 'uploading' ? 'Stop upload' : 'Cancel'}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60"
          >
            <FiUploadCloud aria-hidden="true" /> {stage === 'form' ? 'Upload video' : stage === 'starting' ? 'Starting...' : `Uploading ${percent}%`}
          </button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title *" className="sm:col-span-2">
          <input required minLength={3} maxLength={150} disabled={busy} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Short description" className="sm:col-span-2">
          <input maxLength={1000} disabled={busy} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Attach to a class (optional)">
          <select disabled={busy} value={sessionId} onChange={(e) => setSessionId(e.target.value)} className={inputClass}>
            <option value="">Whole course (not a class)</option>
            {sessions.map((session) => (
              <option key={session.id} value={session.id}>{session.title}</option>
            ))}
          </select>
        </Field>

        <Field label="Status">
          <select disabled={busy} value={status} onChange={(e) => setStatus(e.target.value as ResourceStatus)} className={inputClass}>
            <option value="draft">Draft (students cannot see it)</option>
            <option value="published">Published (shows when the video is ready)</option>
          </select>
        </Field>

        <Field label="Show to students from (optional, Dhaka time)" className="sm:col-span-2">
          <input type="datetime-local" disabled={busy} value={releaseAt} onChange={(e) => setReleaseAt(e.target.value)} className={inputClass} />
        </Field>
      </div>

      <div>
        <span className="mb-2 block text-sm font-semibold text-slate-700">Video file *</span>

        {file ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F5F8FB] px-4 py-3">
            <span className="min-w-0">
              <span data-testid="video-name" className="block truncate text-sm font-bold text-slate-800">{file.name}</span>
              <span className="block text-xs text-slate-500">{formatBytes(file.size)}</span>
            </span>
            {!busy && (
              <button type="button" aria-label="Remove the chosen file" onClick={() => pick(null)} className="rounded-lg p-2 text-slate-500 hover:bg-white">
                <FiX aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500 hover:bg-slate-50">
            <FiUploadCloud aria-hidden="true" className="text-2xl text-[#3A5A78]" />
            <span className="font-semibold text-slate-700">Choose a video</span>
            <span className="text-xs">mp4, mov, mkv, webm...</span>
            <input
              type="file"
              accept="video/*,.mkv,.mov,.mp4,.m4v,.webm"
              data-testid="video-file"
              className="sr-only"
              onChange={(e) => {
                pick(e.target.files?.[0] ?? null);
                e.target.value = '';
              }}
            />
          </label>
        )}

        {stage === 'uploading' && (
          <div className="mt-3" aria-live="polite">
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div data-testid="video-progress" className="h-full rounded-full bg-[#3A5A78] transition-all" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-1 text-xs text-slate-500">Uploading {percent}%. Keep this window open until it finishes.</p>
          </div>
        )}

        <p className="mt-3 rounded-xl bg-[#F5F8FB] p-3 text-xs leading-5 text-slate-600">
          The video goes straight to Mux and is stored privately: it plays only inside this site, for enrolled
          students, after they log in (name and Student ID on the video). There is no download link.
        </p>
      </div>

      <FormError message={error} />
    </ModalFrame>
  );
}