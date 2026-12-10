// frontend/src/components/class/student/AssignmentSubmitModal.tsx

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FiExternalLink } from 'react-icons/fi';

import type { FileInfo } from '@/lib/class/classFilesApi';

import { apiError } from '@/lib/class/classApi';
import { submitAssignment, type StudentAssignment } from '@/lib/class/classAssessApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { Pill } from '../assess/AssessUi';
import FileDownloadButton from '../shared/FileDownloadButton';
import FileUploader from '../shared/FileUploader';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../shared/ModalFrame';

export default function AssignmentSubmitModal({
  assignment,
  onClose,
  onSaved,
}: {
  assignment: StudentAssignment;
  onClose: () => void;
  onSaved: () => void;
}) {
  const sub = assignment.submission;
  const graded = assignment.state === 'graded';
  const readOnly = graded || !assignment.canSubmit;

  const [text, setText] = useState(sub?.text ?? '');
  const [link, setLink] = useState(sub?.link ?? '');
  const [file, setFile] = useState<FileInfo | null>(sub?.file ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving || readOnly) return;

    if (!text.trim() && !link.trim() && !file) {
      setError('Write your answer, add a link or attach a file.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await submitAssignment(assignment.id, {
        text: text.trim(),
        link: link.trim(),
        ...(file ? { fileId: file.id } : {}),
      });
      toast.success(sub ? 'Submission updated' : 'Submitted');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to submit.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow="Assignment"
      title={assignment.title}
      wide
      busy={saving}
      onClose={onClose}
      onSubmit={submit}
      footer={
        readOnly ? (
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
            Close
          </button>
        ) : (
          <FormButtons onClose={onClose} saving={saving} label={sub ? 'Update submission' : 'Submit'} />
        )
      }
    >
      <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Pill tone={assignment.state} />
        <span>Due {formatDhaka(assignment.dueAt)}</span>
        <span>{assignment.maxMarks} marks</span>
        {assignment.overdue && assignment.allowLate && <span className="text-amber-700">Late submissions are accepted (marked late).</span>}
      </p>

      {assignment.instructions && (
        <p className="whitespace-pre-line rounded-xl bg-[#F5F8FB] p-4 text-sm leading-6 text-slate-700">{assignment.instructions}</p>
      )}

      {graded && sub && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm font-bold text-emerald-800">Marks: {sub.marks} / {assignment.maxMarks}</p>
          {sub.feedback && <p className="mt-1 text-sm text-emerald-800">Feedback: {sub.feedback}</p>}
        </div>
      )}

      {!assignment.canSubmit && !sub && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          The due date is over and this assignment does not accept late work.
        </p>
      )}

      {graded && (
        <p className="text-xs text-slate-500">Graded work cannot be changed.</p>
      )}

      <Field label="Your answer">
        <textarea rows={7} maxLength={5000} disabled={readOnly} value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />
      </Field>

      <Field label="Link (optional, https)">
        <input type="url" maxLength={500} disabled={readOnly} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://drive.google.com/..." className={inputClass} />
      </Field>

      <div>
        <span className="mb-2 block text-sm font-semibold text-slate-700">Attach a file (optional)</span>
        {readOnly ? (
          sub?.file ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-[#F5F8FB] px-4 py-3">
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">{sub.file.name}</span>
              <FileDownloadButton file={sub.file} />
            </div>
          ) : (
            <p className="text-xs text-slate-400">No file attached.</p>
          )
        ) : (
          <FileUploader
            purpose="assignment_submission"
            context={{ assignmentId: assignment.id }}
            value={file}
            onChange={setFile}
            label="Choose a file"
          />
        )}
      </div>

      {readOnly && sub?.link && (
        <a href={sub.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 break-all text-sm font-semibold text-[#3A5A78] hover:underline">
          <FiExternalLink aria-hidden="true" className="shrink-0" /> Open your link
        </a>
      )}

      {sub && <p className="text-xs text-slate-400">Last sent {formatDhaka(sub.submittedAt)}</p>}

      <FormError message={error} />
    </ModalFrame>
  );
}