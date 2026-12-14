// frontend/src/components/class/admin/academic/AddStudentsModal.tsx
//
// Pick students (by name, email or Student ID) and enroll them in a batch.

'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Avatar from '../../shared/Avatar';

import { apiError } from '@/lib/class/classApi';
import {
  enrollStudents,
  searchStudents,
  type StudentOption,
} from '@/lib/class/classAcademicApi';
import ModalFrame, { FormError, inputClass } from '../../shared/ModalFrame';

export default function AddStudentsModal({
  batchId,
  batchLabel,
  onClose,
  onDone,
}: {
  batchId: string;
  batchLabel: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<StudentOption[]>([]);
  const [selected, setSelected] = useState<Record<string, StudentOption>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);

    const timer = window.setTimeout(() => {
      searchStudents(search.trim(), batchId)
        .then((result) => active && setRows(result))
        .catch((err) => active && setError(apiError(err, 'Unable to search students.')))
        .finally(() => active && setLoading(false));
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, batchId]);

  const chosen = Object.values(selected);

  function toggle(student: StudentOption) {
    setSelected((current) => {
      const next = { ...current };

      if (next[student.id]) delete next[student.id];
      else next[student.id] = student;

      return next;
    });
  }

  async function submit() {
    if (saving || chosen.length === 0) return;

    setSaving(true);
    setError('');

    try {
      const result = await enrollStudents(batchId, chosen.map((student) => student.id));

      toast.success(
        `Added ${result.added}` +
          (result.skipped ? `, already in batch ${result.skipped}` : '') +
          (result.full ? `, batch full for ${result.full}` : ''),
      );
      onDone();
    } catch (err) {
      setError(apiError(err, 'Unable to enroll the students.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow={`Add students · ${batchLabel}`}
      title="Select students"
      onClose={onClose}
      busy={saving}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            Cancel
          </button>
          <button type="button" onClick={() => void submit()} disabled={saving || chosen.length === 0} className="rounded-xl bg-[#3A5A78] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60">
            {saving ? 'Adding...' : `Add ${chosen.length || ''} student(s)`}
          </button>
        </>
      }
    >
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search name, email or Student ID..."
        maxLength={80}
        autoFocus
        className={inputClass}
      />

      <p className="text-xs text-slate-500">
        Only students who already created a class account (with their Batch-01 Student ID) are listed.
      </p>

      <div className="max-h-72 overflow-y-auto rounded-2xl border border-slate-200">
        {loading ? (
          <p className="p-5 text-sm text-slate-500">Searching...</p>
        ) : rows.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No students found.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((student) => (
              <li key={student.id}>
                <label className="flex cursor-pointer items-center gap-3 p-3 text-sm hover:bg-[#F5F8FB]">
                  <input type="checkbox" checked={Boolean(selected[student.id])} onChange={() => toggle(student)} className="h-4 w-4 accent-[#3A5A78]" />
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      userId={student.id}
                      name={student.fullName}
                      avatar={student.avatar}
                      size={40}
                    />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-slate-800">{student.fullName}</span>
                    <span className="block truncate text-xs text-slate-500">
                      {student.studentId ? `${student.studentId} · ` : ''}{student.email}
                    </span>
                  </span>
                </div>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>

      {chosen.length > 0 && (
        <p className="text-xs font-semibold text-[#3A5A78]">{chosen.length} selected</p>
      )}

      <FormError message={error} />
    </ModalFrame>
  );
}