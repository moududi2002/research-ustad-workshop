// frontend/src/components/class/resources/ResourcesManager.tsx
//
// Add / edit / publish resources of a batch. Used by Admin and Teacher.

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiEdit2,
  FiExternalLink,
  FiEye,
  FiFileText,
  FiLink,
  FiPaperclip,
  FiPlayCircle,
  FiPlus,
  FiRefreshCw,
  FiTrash2,
} from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import {
  deleteResource,
  getManagedResources,
  listResourceBatches,
  type ManageResourcesData,
  type ManagedResource,
  type ResourceBatchOption,
} from '@/lib/class/classRoutineApi';
import { formatBytes } from '@/lib/class/classFilesApi';
import { useClassUser } from '../shared/ClassGuard';
import FileDownloadButton from '../shared/FileDownloadButton';
import ModalFrame from '../shared/ModalFrame';
import VideoPlayer from '../shared/VideoPlayer';
import ResourceFormModal from './ResourceFormModal';

const ICON = { youtube: FiPlayCircle, link: FiLink, note: FiFileText, file: FiPaperclip };

export default function ResourcesManager() {
  const user = useClassUser();

  const [batches, setBatches] = useState<ResourceBatchOption[]>([]);
  const [batchId, setBatchId] = useState('');
  const [data, setData] = useState<ManageResourcesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState<{ resource: ManagedResource | null } | null>(null);
  const [preview, setPreview] = useState<ManagedResource | null>(null);

  useEffect(() => {
    listResourceBatches()
      .then((rows) => {
        setBatches(rows);
        setBatchId(rows[0]?.id ?? '');
        if (!rows.length) setLoading(false);
      })
      .catch((err) => {
        setError(apiError(err, 'Unable to load batches.'));
        setLoading(false);
      });
  }, []);

  const load = useCallback(async () => {
    if (!batchId) return;

    setLoading(true);
    setError('');

    try {
      setData(await getManagedResources(batchId));
    } catch (err) {
      setError(apiError(err, 'Unable to load resources.'));
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(resource: ManagedResource) {
    if (!window.confirm(`Delete "${resource.title}"?`)) return;

    try {
      await deleteResource(resource.id);
      toast.success('Resource deleted');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the resource.'));
    }
  }

  const sessionTitle = (id: string | null) =>
    data?.sessions.find((session) => session.id === id)?.title;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Resources</h1>
          <p className="mt-1 text-sm text-slate-500">
            Recordings, links, notes and files for your students. Drafts stay hidden.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Batch"
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="max-w-[18rem] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-none"
          >
            {batches.map((batch) => (
              <option key={batch.id} value={batch.id}>{batch.code} · {batch.courseTitle}</option>
            ))}
          </select>
          <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
          <button type="button" disabled={!batchId} onClick={() => setForm({ resource: null })} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50">
            <FiPlus aria-hidden="true" /> Add resource
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {batches.length === 0 && !loading && !error && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {user.role === 'teacher' ? 'No batch is assigned to you yet.' : 'Create a batch first (Courses menu).'}
        </div>
      )}

      {data && data.rows.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No resources in this batch yet.
        </div>
      )}

      {data && data.rows.length > 0 && (
        <ul className="space-y-3">
          {data.rows.map((resource) => {
            const Icon = ICON[resource.type];
            const scheduled = resource.releaseAt && new Date(resource.releaseAt).getTime() > Date.now();

            return (
              <li key={resource.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
                <div className="flex min-w-0 items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#3A5A78]">
                    <Icon aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900">{resource.title}</p>
                    {resource.description && <p className="text-sm text-slate-500">{resource.description}</p>}
                    {resource.type === 'file' && resource.file && (
                      <p className="mt-1 text-xs text-slate-500">{resource.file.name} · {formatBytes(resource.file.size)}</p>
                    )}
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className={`rounded-full px-3 py-1 font-bold ${resource.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {resource.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      {scheduled && <span className="rounded-full bg-sky-50 px-3 py-1 font-bold text-sky-700">Shows {formatDhaka(resource.releaseAt)}</span>}
                      <span className="text-slate-400">{sessionTitle(resource.sessionId) ? `Class: ${sessionTitle(resource.sessionId)}` : 'Whole course'}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {resource.type === 'link' && resource.url ? (
                    <a href={resource.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                      <FiExternalLink aria-hidden="true" /> Open
                    </a>
                  ) : resource.type === 'file' && resource.file ? (
                    <FileDownloadButton file={resource.file} />
                  ) : (
                    <button type="button" onClick={() => setPreview(resource)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                      <FiEye aria-hidden="true" /> Preview
                    </button>
                  )}
                  <button type="button" onClick={() => setForm({ resource })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                    <FiEdit2 aria-hidden="true" /> Edit
                  </button>
                  <button type="button" onClick={() => void remove(resource)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">
                    <FiTrash2 aria-hidden="true" /> Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {form && data && (
        <ResourceFormModal
          batchId={data.batch.id}
          sessions={data.sessions}
          resource={form.resource}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            void load();
          }}
        />
      )}

      {preview && (
        <ModalFrame
          eyebrow="Preview"
          title={preview.title}
          wide
          onClose={() => setPreview(null)}
          footer={
            <button type="button" onClick={() => setPreview(null)} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
              Close
            </button>
          }
        >
          {preview.type === 'youtube' && preview.videoId && (
            <VideoPlayer videoId={preview.videoId} title={preview.title} watermark={`${user.fullName} · preview`} />
          )}
          {preview.type === 'note' && (
            <p className="whitespace-pre-line text-sm leading-7 text-slate-700">{preview.body}</p>
          )}
        </ModalFrame>
      )}
    </div>
  );
}