// frontend/src/components/class/assess/AssignmentsManager.tsx
//
// Assignments of a batch. Create / edit needs assignments.manage;
// reading and grading the work needs evaluation.manage.

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiClipboard, FiEdit2, FiEye, FiEyeOff, FiMonitor, FiPlus, FiTrash2 } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  assignmentTypeLabel,
  deleteAssignment,
  getManagedAssignments,
  setAssignmentStatus,
  type ManagedAssignment,
} from '@/lib/class/classAssessApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { useClassUser } from '../shared/ClassGuard';
import AssignmentEditor from './AssignmentEditor';
import AssignmentPreview from './AssignmentPreview';
import { EmptyBox, ErrorBox, PageHeader, Pill, useBatchData } from './AssessUi';

export default function AssignmentsManager() {
  const user = useClassUser();
  const pathname = usePathname();
  const can = (key: string) => user.role === 'super_admin' || user.permissions.includes(key);

  const { batches, batchId, setBatchId, data, loading, error, load, noBatches, noBatchText } =
    useBatchData(getManagedAssignments, 'assignments');

  const [form, setForm] = useState<{ assignment: ManagedAssignment | null } | null>(null);
  const [preview, setPreview] = useState<ManagedAssignment | null>(null);

  async function toggle(assignment: ManagedAssignment) {
    const next = assignment.status === 'published' ? 'draft' : 'published';

    try {
      await setAssignmentStatus(assignment.id, next);
      toast.success(next === 'published' ? 'Assignment published' : 'Assignment hidden from students');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to change the status.'));
    }
  }

  async function remove(assignment: ManagedAssignment) {
    if (!window.confirm(`Delete "${assignment.title}"?`)) return;

    try {
      await deleteAssignment(assignment.id);
      toast.success('Assignment deleted');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the assignment.'));
    }
  }

  const manage = can('assignments.manage');

  if (form && data) {
    return (
      <AssignmentEditor
        data={data}
        assignment={form.assignment}
        onClose={() => setForm(null)}
        onSaved={() => {
          setForm(null);
          void load();
        }}
      />
    );
  }

  if (preview) {
    return (
      <AssignmentPreview
        source={{
          ...preview,
          className: data?.sessions.find((s) => s.id === preview.sessionId)?.title ?? null,
          sections: preview.sections.map((s) => ({ ...s, table: s.table ?? null })),
        }}
        onClose={() => setPreview(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        text={user.role === 'teacher' ? 'You see the assignments you are a teacher of. Other teachers cannot see them.' : 'Give work to students, read it and give marks.'}
        batches={batches}
        batchId={batchId}
        onBatch={setBatchId}
        loading={loading}
        onRefresh={() => void load()}
        action={
          manage ? (
            <button type="button" disabled={!batchId} onClick={() => setForm({ assignment: null })} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50">
              <FiPlus aria-hidden="true" /> New assignment
            </button>
          ) : undefined
        }
      />

      <ErrorBox message={error} />
      {noBatches && <EmptyBox>{noBatchText}</EmptyBox>}
      {data && data.rows.length === 0 && <EmptyBox>No assignments in this batch yet.</EmptyBox>}

      {data && data.rows.length > 0 && (
        <ul className="space-y-3">
          {data.rows.map((assignment) => (
            <li key={assignment.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <div className="min-w-0">
                <p className="font-bold text-slate-900">{assignment.title}</p>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <Pill tone={assignment.status}>{assignment.status === 'published' ? 'Published' : 'Draft'}</Pill>
                  <span className="text-slate-500">Due {formatDhaka(assignment.dueAt)}</span>
                  <span className="text-slate-500">{assignment.maxMarks} marks</span>
                  <span className="text-slate-500">{assignment.submissionCount} / {data.studentCount} submitted</span>
                  {assignment.waitingCount > 0 && <Pill tone="needs_review">{assignment.waitingCount} to mark</Pill>}
                  <span className="rounded-full bg-[#F5F8FB] px-2.5 py-0.5 font-semibold text-[#3A5A78]">{assignment.sections.length ? `${assignment.sections.length} sections` : assignmentTypeLabel(assignment.type)}</span>
                  <span className="text-slate-500">{assignment.teacherNames.length > 1 ? 'Teachers' : 'Teacher'}: {assignment.teacherNames.join(', ') || 'Admins only'}</span>
                  <span className="text-slate-400">{assignment.maxAttempts > 0 ? `${assignment.maxAttempts} attempt${assignment.maxAttempts === 1 ? '' : 's'}` : 'unlimited attempts'}</span>
                  {assignment.allowLate && <span className="text-slate-400">late allowed</span>}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {can('evaluation.manage') && (
                  <Link href={`${pathname}/${assignment.slug ?? assignment.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#263D55] px-3 py-2 text-xs font-bold text-white hover:bg-[#3A5A78]">
                    <FiClipboard aria-hidden="true" /> Read & mark
                  </Link>
                )}
                {assignment.sections.length > 0 && (
                  <button type="button" onClick={() => setPreview(assignment)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                    <FiMonitor aria-hidden="true" /> Preview
                  </button>
                )}
                {manage && (
                  <>
                    <button type="button" onClick={() => void toggle(assignment)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                      {assignment.status === 'published' ? <><FiEyeOff aria-hidden="true" /> Unpublish</> : <><FiEye aria-hidden="true" /> Publish</>}
                    </button>
                    <button type="button" onClick={() => setForm({ assignment })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                      <FiEdit2 aria-hidden="true" /> Edit
                    </button>
                    <button type="button" onClick={() => void remove(assignment)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">
                      <FiTrash2 aria-hidden="true" /> Delete
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}