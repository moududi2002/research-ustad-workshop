// frontend/src/components/class/assess/SubmissionsModal.tsx
//
// Read the work of every student and give marks + feedback.

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiExternalLink, FiRefreshCw } from 'react-icons/fi';

import { formatBytes } from '@/lib/class/classFilesApi';
import FileDownloadButton from '../shared/FileDownloadButton';

import { apiError } from '@/lib/class/classApi';
import {
  getSubmissions,
  gradeSubmission,
  returnSubmission,
  type AssignmentSubmissions,
  type SubmissionRow,
  type SubmissionVersion,
} from '@/lib/class/classAssessApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import Avatar from '../shared/Avatar';
import ModalFrame from '../shared/ModalFrame';
import { ErrorBox, Pill } from './AssessUi';

function WorkView({ item }: { item: Pick<SubmissionVersion, 'text' | 'link' | 'file'> }) {
  return (
    <div className="space-y-3">
      {item.text && (
        <p className="whitespace-pre-line rounded-xl bg-[#F5F8FB] p-3 text-sm leading-6 text-slate-700">{item.text}</p>
      )}

      {item.link && (
        <a href={item.link} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-2 break-all text-sm font-semibold text-[#3A5A78] hover:underline">
          <FiExternalLink aria-hidden="true" className="shrink-0" /> {item.link}
        </a>
      )}

      {item.file && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-slate-800">{item.file.name}</span>
            <span className="block text-xs text-slate-500">{formatBytes(item.file.size)}</span>
          </span>
          <FileDownloadButton file={item.file} />
        </div>
      )}
    </div>
  );
}

function GradeRow({
  row,
  maxMarks,
  canGrade,
  onSaved,
}: {
  row: SubmissionRow;
  maxMarks: number;
  canGrade: boolean;
  onSaved: () => void;
}) {
  const [marks, setMarks] = useState(row.marks === null ? '' : String(row.marks));
  const [feedback, setFeedback] = useState(row.feedback);
  const [saving, setSaving] = useState(false);
  const [sendBack, setSendBack] = useState(false);
  const [note, setNote] = useState('');
  const returned = Boolean(row.returnedAt) && row.marks === null;

  async function giveBack() {
    if (note.trim().length < 3) {
      toast.error('Tell the student what to change (at least 3 letters).');
      return;
    }

    setSaving(true);

    try {
      await returnSubmission(row.submissionId as string, note.trim());
      toast.success('Sent back to the student');
      setSendBack(false);
      setNote('');
      onSaved();
    } catch (err) {
      toast.error(apiError(err, 'Unable to send it back.'));
    } finally {
      setSaving(false);
    }
  }

  async function save() {
    const value = Number(marks);

    if (marks === '' || !Number.isInteger(value) || value < 0 || value > maxMarks) {
      toast.error(`Marks must be a whole number from 0 to ${maxMarks}.`);
      return;
    }

    setSaving(true);

    try {
      await gradeSubmission(row.submissionId as string, value, feedback.trim());
      toast.success('Saved');
      onSaved();
    } catch (err) {
      toast.error(apiError(err, 'Unable to save the marks.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Avatar userId={row.userId} name={row.fullName} avatar={row.avatar} size={38} />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900">{row.fullName}</p>
            <p className="text-xs text-slate-400">{row.studentId ?? ''}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!row.submitted && <Pill tone="not_submitted" />}
          {row.submitted && row.late && <Pill tone="late">Late</Pill>}
          {row.attempt > 1 && <Pill tone="waiting">Attempt {row.attempt}</Pill>}
          {returned && <Pill tone="returned" />}
          {row.submitted && row.marks === null && !returned && <Pill tone="submitted">Needs marks</Pill>}
          {row.marks !== null && <Pill tone="graded">{row.marks} / {maxMarks}</Pill>}
        </div>
      </div>

      {row.submitted && (
        <div className="mt-3 space-y-3">
          <p className="text-[11px] text-slate-400">Sent {formatDhaka(row.submittedAt)}</p>

          <WorkView item={row} />

          {returned && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-800">
              Sent back — waiting for a new version. <span className="font-semibold">Your note:</span> {row.returnNote}
            </p>
          )}

          {(row.history ?? []).length > 0 && (
            <details className="rounded-xl border border-slate-200 bg-white" data-testid="history">
              <summary className="cursor-pointer px-4 py-2.5 text-xs font-bold text-[#3A5A78]">
                Older versions ({(row.history ?? []).length})
              </summary>
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {(row.history ?? []).map((version) => (
                  <li key={version.attempt} className="space-y-2 p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      Attempt {version.attempt} · {formatDhaka(version.submittedAt)}
                      {version.late && <span className="ml-2 text-amber-700">late</span>}
                    </p>
                    {!version.text && !version.link && !version.file ? (
                      <p className="text-xs text-slate-400">Empty.</p>
                    ) : (
                      <WorkView item={version} />
                    )}
                  </li>
                ))}
              </ul>
            </details>
          )}

          {canGrade && (
            <div className="grid gap-3 sm:grid-cols-[7rem_1fr_auto] sm:items-end">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Marks (0-{maxMarks})</span>
                <input type="number" min={0} max={maxMarks} value={marks} onChange={(e) => setMarks(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-hidden focus:border-[#3A5A78]" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Feedback (shown to the student)</span>
                <input maxLength={1000} value={feedback} onChange={(e) => setFeedback(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-hidden focus:border-[#3A5A78]" />
              </label>
              <button type="button" onClick={() => void save()} disabled={saving} className="rounded-xl bg-[#3A5A78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60">
                {saving ? 'Saving...' : row.marks === null ? 'Give marks' : 'Update'}
              </button>
            </div>
          )}

          {canGrade && !sendBack && (
            <button type="button" onClick={() => setSendBack(true)} className="text-xs font-bold text-rose-700 hover:underline">
              {returned ? 'Change the note and send back again' : 'Send back for changes'}
            </button>
          )}

          {canGrade && sendBack && (
            <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/60 p-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-rose-800">What should {row.fullName} change?</span>
                <textarea rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm outline-hidden focus:border-rose-400" />
              </label>
              <p className="text-[11px] text-rose-700">
                {row.marks !== null ? 'The marks you gave will be removed. ' : ''}The student can send a new version, even after the due date.
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => void giveBack()} disabled={saving} className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-60">
                  {saving ? 'Sending...' : 'Send back'}
                </button>
                <button type="button" onClick={() => setSendBack(false)} disabled={saving} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export default function SubmissionsModal({
  assignmentId,
  title,
  canGrade,
  onClose,
  onChanged,
}: {
  assignmentId: string;
  title: string;
  canGrade: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [data, setData] = useState<AssignmentSubmissions | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'todo' | 'missing'>('all');

  const load = useCallback(() => {
    getSubmissions(assignmentId)
      .then(setData)
      .catch((err) => setError(apiError(err, 'Unable to load the submissions.')));
  }, [assignmentId]);

  useEffect(load, [load]);

  const rows = (data?.rows ?? []).filter((row) => {
    if (filter === 'todo') return row.submitted && row.marks === null && !row.returnedAt;
    if (filter === 'missing') return !row.submitted;
    return true;
  });

  return (
    <ModalFrame
      eyebrow="Submissions"
      title={title}
      wide
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
          Close
        </button>
      }
    >
      <ErrorBox message={error} />

      {!data && !error && (
        <div className="flex h-24 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              <strong>{data.summary.submitted}</strong> of {data.summary.students} submitted ·{' '}
              <strong>{data.summary.graded}</strong> graded · full marks {data.assignment.maxMarks}
            </p>
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
              {(['all', 'todo', 'missing'] as const).map((key) => (
                <button key={key} type="button" onClick={() => setFilter(key)} className={`rounded-lg px-3 py-1.5 ${filter === key ? 'bg-white text-[#263D55] shadow-xs' : 'text-slate-500'}`}>
                  {key === 'all' ? 'All' : key === 'todo' ? 'To grade' : 'Not submitted'}
                </button>
              ))}
            </div>
          </div>

          {rows.length === 0 ? (
            <p className="rounded-xl bg-[#F5F8FB] p-6 text-center text-sm text-slate-500">Nobody here.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
              {rows.map((row) => (
                <GradeRow
                  key={row.userId + (row.submittedAt ?? '') + (row.returnedAt ?? '')}
                  row={row}
                  maxMarks={data.assignment.maxMarks}
                  canGrade={canGrade}
                  onSaved={() => {
                    load();
                    onChanged();
                  }}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </ModalFrame>
  );
}