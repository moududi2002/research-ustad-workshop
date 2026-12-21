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
  FiLock,
  FiMonitor,
  FiPaperclip,
  FiPlayCircle,
  FiPlus,
  FiRefreshCw,
  FiTrash2,
  FiUploadCloud,
  FiVideo,
} from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import {
  createDomainLock,
  deleteResource,
  getManagedResources,
  getMuxSetup,
  getVideoPreview,
  listResourceBatches,
  type ManageResourcesData,
  type MuxPlayback,
  type MuxSetup,
  type ManagedResource,
  type ResourceBatchOption,
} from '@/lib/class/classRoutineApi';
import { formatBytes } from '@/lib/class/classFilesApi';
import { useClassUser } from '../shared/ClassGuard';
import FileDownloadButton from '../shared/FileDownloadButton';
import ModalFrame from '../shared/ModalFrame';
import MuxVideoPlayer from '../shared/MuxVideoPlayer';
import VideoPlayer from '../shared/VideoPlayer';
import ResourceComments from './ResourceComments';
import ResourceFormModal from './ResourceFormModal';
import VideoUploadModal from './VideoUploadModal';
import { defaultBatchId } from '@/lib/class/defaultBatch';

const ICON = { youtube: FiPlayCircle, link: FiLink, note: FiFileText, file: FiPaperclip, mux: FiVideo };

const MUX_LABEL = {
  uploading: ['Uploading', 'bg-amber-50 text-amber-700'],
  processing: ['Processing...', 'bg-sky-50 text-sky-700'],
  ready: ['Video ready', 'bg-emerald-50 text-emerald-700'],
  errored: ['Failed', 'bg-red-50 text-red-700'],
} as const;

export default function ResourcesManager() {
  const user = useClassUser();

  const [batches, setBatches] = useState<ResourceBatchOption[]>([]);
  const [batchId, setBatchId] = useState('');
  const [data, setData] = useState<ManageResourcesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState<{ resource: ManagedResource | null } | null>(null);
  const [preview, setPreview] = useState<ManagedResource | null>(null);
  const [setup, setSetup] = useState<MuxSetup | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [video, setVideo] = useState<{ title: string; mux: MuxPlayback; viewer: { name: string; studentId: string } } | null>(null);
  const [lock, setLock] = useState<{ id: string; domains: string[] } | null>(null);
  const [lockBusy, setLockBusy] = useState(false);

  useEffect(() => {
    getMuxSetup().then(setSetup).catch(() => setSetup(null));
  }, []);

  useEffect(() => {
    listResourceBatches()
      .then((rows) => {
        setBatches(rows);
        setBatchId(defaultBatchId(rows));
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

  // Videos that are still on their way refresh themselves.
  const waiting = !!data?.rows.some((r) => r.mux && (r.mux.status === 'uploading' || r.mux.status === 'processing'));

  useEffect(() => {
    if (!waiting || !batchId) return;

    const timer = setInterval(() => {
      getManagedResources(batchId).then(setData).catch(() => undefined);
    }, 8000);

    return () => clearInterval(timer);
  }, [waiting, batchId]);

  async function openVideo(resource: ManagedResource) {
    try {
      const answer = await getVideoPreview(resource.id);
      setVideo({ title: resource.title, ...answer });
    } catch (err) {
      toast.error(apiError(err, 'Unable to open the video.'));
    }
  }

  async function makeLock() {
    setLockBusy(true);

    try {
      setLock(await createDomainLock());
    } catch (err) {
      toast.error(apiError(err, 'Unable to create the domain lock.'));
    } finally {
      setLockBusy(false);
    }
  }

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
            className="max-w-[18rem] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-hidden"
          >
            {batches.map((batch) => (
              <option key={batch.id} value={batch.id}>{batch.code} · {batch.courseTitle}</option>
            ))}
          </select>
          <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
          {setup?.canUpload && (
            <button type="button" disabled={!batchId || !setup.api || !setup.signing} onClick={() => setUploadOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-[#3A5A78] bg-white px-5 py-3 text-sm font-bold text-[#3A5A78] hover:bg-[#F5F8FB] disabled:opacity-50">
              <FiUploadCloud aria-hidden="true" /> Upload video
            </button>
          )}
          <button type="button" disabled={!batchId || (data?.scope === 'own' && data.sessions.length === 0)} onClick={() => setForm({ resource: null })} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50">
            <FiPlus aria-hidden="true" /> Add resource
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {data?.scope === 'own' && (
        <p data-testid="own-scope-note" className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm leading-6 text-sky-900">
          You see what you added yourself, and the published resources of the Admin for the course and for
          the classes you teach (read only; you can comment on them). Your drafts are private to you and the
          Admin. Other teachers&apos; resources and other classes are not shown.
        </p>
      )}

      {setup?.canUpload && (!setup.api || !setup.signing) && (
        <p data-testid="mux-setup-warning" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
          Video upload is not set up yet. Add the Mux keys (MUX_TOKEN_ID, MUX_TOKEN_SECRET, MUX_SIGNING_KEY_ID,
          MUX_SIGNING_PRIVATE_KEY) to the server .env and restart the backend.
        </p>
      )}

      {setup?.canUpload && setup.api && setup.signing && !setup.domainLock && !lock && (
        <div data-testid="mux-lock-hint" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm leading-6 text-sky-900">
          <span>
            Recommended: lock the videos to this website, so a copied video link does not play anywhere else.
          </span>
          <button type="button" disabled={lockBusy} onClick={() => void makeLock()} className="rounded-lg bg-[#3A5A78] px-4 py-2 text-xs font-bold text-white hover:bg-[#263D55] disabled:opacity-60">
            {lockBusy ? 'Creating...' : 'Create domain lock'}
          </button>
        </div>
      )}

      {lock && (
        <div data-testid="mux-lock-result" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900">
          <p className="font-bold">Domain lock created for: {lock.domains.join(', ')}</p>
          <p className="mt-1">Add this line to the server .env and restart the backend (only once):</p>
          <code className="mt-2 block break-all rounded-lg bg-white px-3 py-2 text-xs text-slate-800">MUX_PLAYBACK_RESTRICTION_ID={lock.id}</code>
        </div>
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
                    {resource.mux && (
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span data-testid="mux-state" className={`rounded-full px-3 py-1 font-bold ${MUX_LABEL[resource.mux.status][1]}`}>
                          {MUX_LABEL[resource.mux.status][0]}
                        </span>
                        {resource.mux.duration !== null && <span className="text-slate-500">{Math.floor(resource.mux.duration / 60)} min</span>}
                        {resource.mux.error && <span className="text-red-600">{resource.mux.error}</span>}
                      </p>
                    )}
                    {resource.instruction && (
                      <div data-testid="instruction-row" className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[#D79A89]/50 bg-[#FBF3F0] px-3 py-2">
                        <span className="text-xs font-bold text-[#263D55]">Teacher instruction</span>
                        <span className="min-w-0 truncate text-xs text-slate-600">{resource.instruction.name}</span>
                        <FileDownloadButton file={resource.instruction} />
                        <span className="text-[11px] text-slate-500">Not shown to students</span>
                      </div>
                    )}
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      {resource.isPresentation && (
                        <span data-testid="presentation-badge" className="inline-flex items-center gap-1 rounded-full bg-[#263D55] px-3 py-1 font-bold text-white">
                          <FiMonitor aria-hidden="true" /> Presentation Kit
                        </span>
                      )}
                      {resource.status === 'published' && !resource.isPresentation && !!resource.audience && resource.audience !== 'all' && (
                        <span data-testid="audience-badge" className="rounded-full bg-[#FBF3F0] px-3 py-1 font-bold text-[#8A5A4C]">
                          {resource.audience === 'teachers' ? 'Teachers only' : 'Students only'}
                        </span>
                      )}
                      {resource.status === 'draft' && (
                        <span data-testid="draft-private" className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-500">
                          {resource.origin === 'me' ? 'Private draft' : 'Draft (only you and Admin)'}
                        </span>
                      )}
                      <span data-testid="origin-badge" className="rounded-full bg-[#F5F8FB] px-3 py-1 font-bold text-[#3A5A78]">
                        {resource.creator && resource.creator.role === 'teacher'
                          ? `Teacher: ${resource.creator.name}`
                          : resource.creator
                            ? `Admin: ${resource.creator.name}`
                            : resource.origin === 'me'
                              ? 'Yours'
                              : resource.origin === 'admin'
                                ? 'By Admin'
                                : 'By a teacher'}
                      </span>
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
                  ) : resource.type === 'mux' ? (
                    resource.mux?.status === 'ready' ? (
                      <button type="button" onClick={() => void openVideo(resource)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                        <FiEye aria-hidden="true" /> Preview
                      </button>
                    ) : null
                  ) : (
                    <button type="button" onClick={() => setPreview(resource)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                      <FiEye aria-hidden="true" /> Preview
                    </button>
                  )}
                  {resource.canEdit ? (
                    <>
                      <button type="button" onClick={() => setForm({ resource })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                        <FiEdit2 aria-hidden="true" /> Edit
                      </button>
                      <button type="button" onClick={() => void remove(resource)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">
                        <FiTrash2 aria-hidden="true" /> Delete
                      </button>
                    </>
                  ) : (
                    <span data-testid="read-only" className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-500">
                      <FiLock aria-hidden="true" /> Read only
                    </span>
                  )}
                </div>

                <ResourceComments key={resource.id + (resource.comments ?? []).length} resource={resource} canDeleteAny={user.role !== 'teacher'} />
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

      {uploadOpen && data && (
        <VideoUploadModal
          batchId={data.batch.id}
          sessions={data.sessions}
          onClose={() => setUploadOpen(false)}
          onDone={() => {
            setUploadOpen(false);
            void load();
          }}
        />
      )}

      {video && (
        <ModalFrame
          eyebrow="Preview"
          title={video.title}
          wide
          onClose={() => setVideo(null)}
          footer={
            <button type="button" onClick={() => setVideo(null)} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
              Close
            </button>
          }
        >
          <MuxVideoPlayer
            playbackId={video.mux.playbackId}
            token={video.mux.token}
            title={video.title}
            watermark={`${video.viewer.name} · preview`}
          />
        </ModalFrame>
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