// frontend/src/components/class/student/StudentCourseView.tsx
//
// A student's view of one batch: modules and classes. (Routine, meeting
// links, resources, exams and assignments are added in the next steps.)

'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  FiArrowLeft,
  FiAward,
  FiCheckSquare,
  FiCheckCircle,
  FiClock,
  FiExternalLink,
  FiFileText,
  FiLink,
  FiPaperclip,
  FiPlayCircle,
  FiRefreshCw,
  FiUser,
} from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatDay, formatDhaka } from '@/lib/class/dhakaTime';
import { getMyBatch, type BatchCurriculum } from '@/lib/class/classAcademicApi';
import { formatBytes } from '@/lib/class/classFilesApi';
import { getStudentResources, type StudentResource } from '@/lib/class/classRoutineApi';
import { getMyPrograms, registrationForBatch, type MyPrograms } from '@/lib/class/classProgramsApi';
import { StatusBadge } from '../admin/academic/statusBadges';
import ClassShell from '../shared/ClassShell';
import TeacherLinks from '../shared/TeacherLinks';
import { STUDENT_NAV } from './studentNav';
import useNamedCourseUrl from './useNamedCourseUrl';

function ResourceList({ items }: { items: StudentResource[] }) {
  if (items.length === 0) return null;

  return (
    <ul className="mt-3 space-y-2">
      {items.map((item) => {
        const Icon =
          item.type === 'youtube' || item.type === 'mux' ? FiPlayCircle : item.type === 'note' ? FiFileText : item.type === 'file' ? FiPaperclip : FiLink;
        const inner = (
          <>
            <Icon aria-hidden="true" className="shrink-0 text-[#3A5A78]" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-800">{item.title}</span>
              {item.description && <span className="block truncate text-xs text-slate-500">{item.description}</span>}
              {item.type === 'mux' && item.duration ? (
                <span className="block truncate text-xs text-slate-400">Video · {Math.max(1, Math.round(item.duration / 60))} min</span>
              ) : null}
              {item.type === 'file' && item.file && (
                <span className="block truncate text-xs text-slate-400">{item.file.name} · {formatBytes(item.file.size)}</span>
              )}
            </span>
            {item.type === 'link' && <FiExternalLink aria-hidden="true" className="ml-auto shrink-0 text-slate-400" />}
          </>
        );
        const cls = 'flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F5F8FB] px-4 py-3 transition hover:border-[#3A5A78]/40';

        return (
          <li key={item.id}>
            {item.type === 'link' && item.url ? (
              <a href={item.url} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
            ) : (
              <Link href={`/class/student/watch/${item.slug ?? item.id}`} className={cls}>{inner}</Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function StudentCourseView() {
  const params = useParams<{ batchId: string }>();
  useNamedCourseUrl();
  const [data, setData] = useState<BatchCurriculum | null>(null);
  const [error, setError] = useState('');
  const [resources, setResources] = useState<StudentResource[]>([]);
  const [my, setMy] = useState<MyPrograms | null>(null);

  useEffect(() => {
    getMyPrograms()
      .then(setMy)
      .catch(() => setMy(null));

    getMyBatch(params.batchId)
      .then(setData)
      .catch((err) => setError(apiError(err, 'Unable to open this course.')));

    getStudentResources(params.batchId)
      .then(setResources)
      .catch(() => undefined);
  }, [params.batchId]);

  const general = resources.filter((item) => !item.sessionId);
  const registration = registrationForBatch(my, data?.batch.id ?? '');

  return (
    <ClassShell nav={STUDENT_NAV}>
      <Link href="/class/student" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
        <FiArrowLeft aria-hidden="true" /> My courses
      </Link>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {!data && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <section className="rounded-2xl bg-[#263D55] p-6 text-white shadow-card sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
              {data.batch.name} · {data.batch.code}
            </p>
            <h1 className="mt-2 font-display text-2xl font-extrabold">{data.course.title}</h1>
            {data.course.summary && <p className="mt-2 text-sm text-slate-200">{data.course.summary}</p>}
            <p className="mt-3 text-xs text-slate-300">
              {formatDay(data.batch.startDate)} → {formatDay(data.batch.endDate)}
            </p>

            {(registration || my?.studentId) && (
              <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-4 text-xs">
                {registration && (
                  <div>
                    <dt className="text-slate-300">Registration ID ({registration.shortTitle})</dt>
                    <dd className="mt-0.5 text-sm font-bold">{registration.registrationId}</dd>
                  </div>
                )}
                {my?.studentId && (
                  <div>
                    <dt className="text-slate-300">Student ID</dt>
                    <dd className="mt-0.5 text-sm font-bold">{my.studentId}</dd>
                  </div>
                )}
              </dl>
            )}
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              href={`/class/student/courses/${params.batchId}/work`}
              className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition hover:border-[#3A5A78]/40"
            >
              <span className="flex items-center gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#3A5A78]">
                  <FiAward aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-display text-lg font-bold text-[#263D55]">Exams, assignments & results</span>
                  <span className="block text-sm text-slate-500">Take exams, submit your work and see your marks.</span>
                </span>
              </span>
              <span className="text-sm font-bold text-[#3A5A78] transition group-hover:translate-x-1">Open →</span>
            </Link>
            <Link
              href={`/class/student/courses/${params.batchId}/attendance`}
              className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition hover:border-[#3A5A78]/40"
            >
              <span className="flex items-center gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#3A5A78]">
                  <FiCheckSquare aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-display text-lg font-bold text-[#263D55]">My attendance</span>
                  <span className="block text-sm text-slate-500">See which classes you attended.</span>
                </span>
              </span>
              <span className="text-sm font-bold text-[#3A5A78] transition group-hover:translate-x-1">Open →</span>
            </Link>
          </div>

          {data.course.description && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-7 text-slate-600 shadow-soft">
              <p className="whitespace-pre-line">{data.course.description}</p>
            </section>
          )}

          {general.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
              <h2 className="font-display text-lg font-extrabold text-[#263D55]">Course resources</h2>
              <ResourceList items={general} />
            </section>
          )}

          {data.modules.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              The course content will appear here soon.
            </div>
          )}

          {data.modules.map((module, moduleIndex) => (
            <section key={module.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
              <div className="border-b border-slate-100 bg-[#F5F8FB] p-5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#B07468]">Module {moduleIndex + 1}</p>
                <h2 className="font-display text-lg font-extrabold text-[#263D55]">{module.title}</h2>
                {module.summary && <p className="mt-1 text-sm text-slate-500">{module.summary}</p>}
              </div>

              {module.sessions.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">Classes will be announced soon.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {module.sessions.map((session, index) => (
                    <li key={session.id} className="p-5">
                      <div className="flex flex-wrap items-center gap-3">
                        {session.status === 'completed' && <FiCheckCircle aria-hidden="true" className="text-emerald-600" />}
                        <p className="font-bold text-slate-900">
                          <span className="mr-2 text-slate-400">{index + 1}.</span>{session.title}
                        </p>
                        <StatusBadge status={session.status} />
                      </div>
                      {session.summary && <p className="mt-1 text-sm text-slate-500">{session.summary}</p>}
                      <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5"><FiClock aria-hidden="true" />{formatDhaka(session.startsAt)}{session.durationMinutes ? ` · ${session.durationMinutes} min` : ''}</span>
                        {session.teachers && session.teachers.length > 0 && (
                          <span className="inline-flex items-center gap-1.5"><FiUser aria-hidden="true" /><TeacherLinks teachers={session.teachers} /></span>
                        )}
                      </p>
                      <ResourceList items={resources.filter((item) => item.sessionId === session.id)} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </ClassShell>
  );
}