// frontend/src/components/class/student/StudentWatch.tsx
//
// Opens one resource: YouTube video (with watermark), note or link.

'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FiArrowLeft, FiExternalLink, FiPaperclip, FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatBytes } from '@/lib/class/classFilesApi';
import { getWatch, type WatchData } from '@/lib/class/classRoutineApi';
import { useNamedAddress } from '@/lib/class/useNamedAddress';
import FileDownloadButton from '../shared/FileDownloadButton';
import ClassShell from '../shared/ClassShell';
import MuxVideoPlayer from '../shared/MuxVideoPlayer';
import VideoPlayer from '../shared/VideoPlayer';
import { STUDENT_NAV } from './studentNav';

export default function StudentWatch() {
  const params = useParams<{ resourceId: string }>();
  const router = useRouter();
  const [data, setData] = useState<WatchData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getWatch(params.resourceId)
      .then(setData)
      .catch((err) => setError(apiError(err, 'Unable to open this resource.')));
  }, [params.resourceId]);

  const resource = data?.resource;

  useNamedAddress(params.resourceId, resource?.slug);

  return (
    <ClassShell nav={STUDENT_NAV}>
      <button
        type="button"
        onClick={() => (data ? router.push(`/class/student/courses/${data.resource.batchSlug ?? data.resource.batchId}`) : router.push('/class/student'))}
        className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]"
      >
        <FiArrowLeft aria-hidden="true" /> Back to course
      </button>

      {error && (
        <div className="space-y-3">
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
          <Link href="/class/student" className="text-sm font-bold text-[#3A5A78]">My courses</Link>
        </div>
      )}

      {!data && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {data && resource && (
        <div className="mx-auto max-w-4xl">
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">{resource.title}</h1>
          {resource.description && <p className="mt-2 text-sm leading-6 text-slate-500">{resource.description}</p>}

          <div className="mt-5">
            {resource.type === 'youtube' && resource.videoId && (
              <VideoPlayer
                videoId={resource.videoId}
                title={resource.title}
                watermark={`${data.viewer.name} · ${data.viewer.studentId}`}
              />
            )}

            {resource.type === 'mux' && data.mux && (
              <MuxVideoPlayer
                playbackId={data.mux.playbackId}
                token={data.mux.token}
                title={resource.title}
                watermark={`${data.viewer.name} · ${data.viewer.studentId}`}
              />
            )}

            {resource.type === 'note' && (
              <article className="whitespace-pre-line rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-7 text-slate-700 shadow-soft">
                {resource.body}
              </article>
            )}

            {resource.type === 'file' && resource.file && (
              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#3A5A78]">
                  <FiPaperclip aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-slate-900">{resource.file.name}</span>
                  <span className="block text-xs text-slate-500">{formatBytes(resource.file.size)}</span>
                </span>
                <FileDownloadButton
                  file={resource.file}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-6 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60"
                />
              </div>
            )}

            {resource.type === 'link' && resource.url && (
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-6 py-3 text-sm font-bold text-white hover:bg-[#263D55]"
              >
                Open link <FiExternalLink aria-hidden="true" />
              </a>
            )}
          </div>

          {(resource.type === 'youtube' || resource.type === 'mux') && (
            <p className="mt-4 text-xs leading-5 text-slate-400">
              This video is for enrolled students only. Your name and Student ID are shown on the video. Please do not share it.
            </p>
          )}
        </div>
      )}
    </ClassShell>
  );
}