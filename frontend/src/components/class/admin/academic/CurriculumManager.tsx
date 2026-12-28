// frontend/src/components/class/admin/academic/CurriculumManager.tsx
//
// One batch: its modules (shared by the course) and the classes of the batch.

'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiArrowDown,
  FiArrowLeft,
  FiArrowUp,
  FiClock,
  FiEdit2,
  FiPlus,
  FiRefreshCw,
  FiTrash2,
  FiUser,
  FiUsers,
} from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatDay, formatDhaka } from '@/lib/class/dhakaTime';
import {
  deleteModule,
  deleteSession,
  getBatchCurriculum,
  listTeachers,
  reorderModules,
  reorderSessions,
  type BatchCurriculum,
  type ModuleRow,
  type SessionRow,
  type TeacherOption,
} from '@/lib/class/classAcademicApi';
import ModuleFormModal from './ModuleFormModal';
import SessionFormModal from './SessionFormModal';
import { useNamedAddress } from '@/lib/class/useNamedAddress';
import { StatusBadge } from './statusBadges';
import TeacherLinks from '../../shared/TeacherLinks';

function move<T extends { id: string }>(items: T[], id: string, delta: -1 | 1) {
  const ids = items.map((item) => item.id);
  const index = ids.indexOf(id);
  const target = index + delta;

  if (index < 0 || target < 0 || target >= ids.length) return null;

  [ids[index], ids[target]] = [ids[target], ids[index]];

  return ids;
}

export default function CurriculumManager() {
  const params = useParams<{ batchId: string }>();
  const batchId = params.batchId;

  const [data, setData] = useState<BatchCurriculum | null>(null);
  useNamedAddress(batchId, data?.batch.slug);

  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [moduleModal, setModuleModal] = useState<{ module: ModuleRow | null } | null>(null);
  const [sessionModal, setSessionModal] = useState<{ moduleId: string; session: SessionRow | null } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [curriculum, teacherRows] = await Promise.all([
        getBatchCurriculum(batchId),
        listTeachers(),
      ]);

      setData(curriculum);
      setTeachers(teacherRows);
    } catch (err) {
      setError(apiError(err, 'Unable to load this batch.'));
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<unknown>, success: string) {
    try {
      await action();
      if (success) toast.success(success);
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Something went wrong.'));
    }
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link href="/class/admin/courses" className="inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
          <FiArrowLeft aria-hidden="true" /> Back to courses
        </Link>
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex h-40 items-center justify-center gap-3 text-sm text-slate-500">
        <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
      </div>
    );
  }

  const { course, batch, modules } = data;

  return (
    <div className="space-y-6">
      <Link href="/class/admin/courses" className="inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
        <FiArrowLeft aria-hidden="true" /> Back to courses
      </Link>

      <section className="rounded-2xl bg-[#263D55] p-6 text-white shadow-card sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">{course.title}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-extrabold">{batch.name}</h1>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">{batch.code}</span>
          <StatusBadge status={batch.status} />
        </div>
        <p className="mt-2 text-sm text-slate-200">
          {formatDay(batch.startDate)} → {formatDay(batch.endDate)}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setModuleModal({ module: null })} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#263D55] hover:bg-slate-100">
            <FiPlus aria-hidden="true" /> Add module
          </button>
          <Link href={`/class/admin/enrollments?batch=${batch.slug ?? batch.id}`} className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold hover:bg-white/25">
            <FiUsers aria-hidden="true" /> Students
          </Link>
        </div>
      </section>

      {modules.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No modules yet. Add the first module, then add classes inside it.
        </div>
      )}

      {modules.map((module, moduleIndex) => (
        <section key={module.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-[#F5F8FB] p-5">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#B07468]">Module {moduleIndex + 1}</p>
              <h2 className="font-display text-lg font-extrabold text-[#263D55]">{module.title}</h2>
              {module.summary && <p className="mt-1 text-sm text-slate-500">{module.summary}</p>}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" aria-label="Move module up" disabled={moduleIndex === 0}
                onClick={() => { const ids = move(modules, module.id, -1); if (ids) void run(() => reorderModules(course.id, ids), ''); }}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><FiArrowUp /></button>
              <button type="button" aria-label="Move module down" disabled={moduleIndex === modules.length - 1}
                onClick={() => { const ids = move(modules, module.id, 1); if (ids) void run(() => reorderModules(course.id, ids), ''); }}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><FiArrowDown /></button>
              <button type="button" onClick={() => setSessionModal({ moduleId: module.id, session: null })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3A5A78] px-3 py-2 text-xs font-bold text-white hover:bg-[#263D55]"><FiPlus aria-hidden="true" /> Add class</button>
              <button type="button" onClick={() => setModuleModal({ module })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><FiEdit2 aria-hidden="true" /> Edit</button>
              <button type="button"
                onClick={() => { if (window.confirm(`Delete the module "${module.title}"?`)) void run(() => deleteModule(module.id), 'Module deleted'); }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"><FiTrash2 aria-hidden="true" /> Delete</button>
            </div>
          </div>

          {module.sessions.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No classes in this module for this batch yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {module.sessions.map((session, index) => (
                <li key={session.id} className="flex flex-wrap items-start justify-between gap-3 p-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="font-bold text-slate-900">
                        <span className="mr-2 text-slate-400">{index + 1}.</span>{session.title}
                      </p>
                      <StatusBadge status={session.status} />
                    </div>
                    {session.summary && <p className="mt-1 text-sm text-slate-500">{session.summary}</p>}
                    <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5"><FiClock aria-hidden="true" />{formatDhaka(session.startsAt)}{session.durationMinutes ? ` · ${session.durationMinutes} min` : ''}</span>
                      <span className="inline-flex items-center gap-1.5"><FiUser aria-hidden="true" /><TeacherLinks teachers={session.teachers ?? []} empty="No teacher assigned" /></span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button type="button" aria-label="Move class up" disabled={index === 0}
                      onClick={() => { const ids = move(module.sessions, session.id, -1); if (ids) void run(() => reorderSessions(batch.id, module.id, ids), ''); }}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><FiArrowUp /></button>
                    <button type="button" aria-label="Move class down" disabled={index === module.sessions.length - 1}
                      onClick={() => { const ids = move(module.sessions, session.id, 1); if (ids) void run(() => reorderSessions(batch.id, module.id, ids), ''); }}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><FiArrowDown /></button>
                    <button type="button" onClick={() => setSessionModal({ moduleId: module.id, session })}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><FiEdit2 aria-hidden="true" /> Edit</button>
                    <button type="button"
                      onClick={() => { if (window.confirm(`Delete the class "${session.title}"?`)) void run(() => deleteSession(session.id), 'Class deleted'); }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"><FiTrash2 aria-hidden="true" /> Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {moduleModal && (
        <ModuleFormModal
          courseId={course.id}
          module={moduleModal.module}
          onClose={() => setModuleModal(null)}
          onSaved={() => { setModuleModal(null); void load(); }}
        />
      )}

      {sessionModal && (
        <SessionFormModal
          batchId={batch.id}
          modules={modules}
          moduleId={sessionModal.moduleId}
          session={sessionModal.session}
          teachers={teachers}
          onClose={() => setSessionModal(null)}
          onSaved={() => { setSessionModal(null); void load(); }}
        />
      )}
    </div>
  );
}