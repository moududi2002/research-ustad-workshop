// frontend/src/components/class/assess/SubmissionGrader.tsx
//
// The work of one student with marks and a comment for every section.

'use client';

import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiAlertTriangle, FiCheck, FiCornerUpLeft, FiRotateCcw, FiSave } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  cancelSubmission,
  gradeSubmission,
  restoreSubmission,
  returnSubmission,
  type AssignmentSection,
  type AssignmentSubmissions,
  type SubmissionRow,
  type SubmissionVersion,
} from '@/lib/class/classAssessApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import Avatar from '../shared/Avatar';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../shared/ModalFrame';
import { Pill } from './AssessUi';
import SectionAnswerView, { AnswerFile, AnswerLink, AnswerText } from './SectionAnswerView';

const QUICK = [
  'Well done.',
  'Explain this in more detail.',
  'Add the source or DOI.',
  'This does not answer the question.',
  'Write it in your own words.',
];

const card = 'overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft';

function Comment({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="block">
        <span className="mb-1.5 block text-xs font-bold text-slate-600">{label}</span>
        <textarea rows={2} maxLength={2000} value={value} onChange={(e) => onChange(e.target.value)} className="field-sizing-content min-h-20 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm leading-6 outline-hidden focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10" />
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {QUICK.map((text) => (
          <button key={text} type="button" onClick={() => onChange(`${value.trim()}${value.trim() ? ' ' : ''}${text}`.slice(0, 2000))} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 hover:border-[#3A5A78] hover:text-[#3A5A78]">
            + {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function SimpleWork({ item }: { item: Pick<SubmissionVersion, 'text' | 'link' | 'file'> }) {
  return (
    <div className="space-y-3">
      {item.text && <AnswerText text={item.text} />}
      {item.link && <AnswerLink href={item.link} />}
      {item.file && <AnswerFile file={item.file} />}
      {!item.text && !item.link && !item.file && <p className="text-sm italic text-slate-400">Empty.</p>}
    </div>
  );
}

// Send back, or cancel for AI: both need a reason.
function ReasonModal({
  kind,
  name,
  sections,
  onClose,
  onDone,
  submissionId,
  before,
}: {
  kind: 'return' | 'cancel';
  name: string;
  sections: AssignmentSection[];
  onClose: () => void;
  onDone: () => void;
  submissionId: string;
  // Saves what the teacher typed first, so nothing is lost.
  before: () => Promise<void>;
}) {
  const cancel = kind === 'cancel';
  const [reason, setReason] = useState('');
  const [found, setFound] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  return (
    <ModalFrame
      eyebrow={cancel ? 'AI-written answer' : 'Send back for changes'}
      title={cancel ? `Cancel the work of ${name}` : name}
      busy={saving}
      onClose={onClose}
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');

        try {
          await before();

          if (cancel) await cancelSubmission(submissionId, reason.trim(), found);
          else await returnSubmission(submissionId, reason.trim());

          toast.success(cancel ? 'Assignment cancelled' : 'Sent back to the student');
          onDone();
        } catch (err) {
          setError(apiError(err, 'That did not work. Please try again.'));
          setSaving(false);
        }
      }}
      footer={<FormButtons onClose={onClose} saving={saving} label={cancel ? 'Cancel this assignment' : 'Send back'} closeLabel="Go back" />}
    >
      {cancel ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800">
          The <strong>whole assignment</strong> gets 0 marks, even if AI was found in only one answer. The student sees the reason. You can undo this later.
        </p>
      ) : (
        <p className="text-sm leading-6 text-slate-600">
          The student can send a new version, even after the due date. Marks already given are removed. Your comments under the sections are shown to the student, the marks are not.
        </p>
      )}

      {cancel && sections.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-700">Where was it found?</p>
          <div className="space-y-2">
            {sections.map((s, i) => (
              <label key={s.id} className="flex items-center gap-2.5 text-sm text-slate-700">
                <input type="checkbox" checked={found.includes(s.id)} onChange={(e) => setFound((list) => (e.target.checked ? [...list, s.id] : list.filter((id) => id !== s.id)))} className="h-4 w-4 accent-red-600" />
                {i + 1}. {s.title}
              </label>
            ))}
          </div>
        </div>
      )}

      <Field label={cancel ? 'Reason *' : 'What should the student change? *'}>
        <textarea required autoFocus minLength={3} maxLength={1000} rows={4} value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} />
      </Field>
      <FormError message={error} />
    </ModalFrame>
  );
}

export default function SubmissionGrader({
  assignment,
  row,
  onDirty,
  onSaved,
}: {
  assignment: AssignmentSubmissions['assignment'];
  row: SubmissionRow;
  onDirty: (dirty: boolean) => void;
  // true = go on with the next student.
  onSaved: (goNext: boolean) => void;
}) {
  const { sections } = assignment;
  const [marks, setMarks] = useState<Record<string, string>>(() =>
    Object.fromEntries(sections.map((s) => [s.id, String(row.review?.sections[s.id]?.marks ?? '')])),
  );
  const [comments, setComments] = useState<Record<string, string>>(() =>
    Object.fromEntries(sections.map((s) => [s.id, row.review?.sections[s.id]?.feedback ?? ''])),
  );
  const [simpleMarks, setSimpleMarks] = useState(row.marks === null ? '' : String(row.marks));
  const [feedback, setFeedback] = useState(row.review?.feedback ?? (row.cancelled ? '' : row.feedback));
  const [saving, setSaving] = useState(false);
  const [typed, setTyped] = useState(false);
  const [asking, setAsking] = useState<'return' | 'cancel' | null>(null);

  // Stops two teachers from writing over each other's marks.
  const seen = useRef(row.review?.savedAt ?? row.gradedAt ?? '');

  const graded = row.marks !== null;
  const marked = sections.filter((s) => s.marks > 0);
  const open = marked.filter((s) => marks[s.id] === '');
  const total = marked.reduce((sum, s) => sum + (Number(marks[s.id]) || 0), 0);
  const change = (action: () => void) => {
    action();
    setTyped(true);
    onDirty(true);
  };

  const sectionGrades = () =>
    sections.map((s) => ({
      sectionId: s.id,
      marks: marks[s.id] === '' ? null : Number(marks[s.id]),
      feedback: comments[s.id].trim(),
    }));

  async function keepTyped() {
    if (!typed || !sections.length || graded) return;

    seen.current = await gradeSubmission(row.submissionId as string, {
      sections: sectionGrades(),
      feedback: feedback.trim(),
      release: false,
      attempt: row.attempt,
      seen: seen.current,
    });
  }

  async function save(release: boolean) {
    const wrong = marked.find((s) => {
      const value = Number(marks[s.id]);

      return marks[s.id] !== '' && !(value >= 0 && value <= s.marks && Number.isInteger(value * 2));
    });

    if (wrong) {
      toast.error(`"${wrong.title}": use 0 to ${wrong.marks}, whole or half marks.`);
      return;
    }

    if (release && open.length) {
      toast.error(`Give marks for "${open[0].title}" first.`);
      document.getElementById(`grade-${open[0].id}`)?.focus();
      return;
    }

    if (!sections.length) {
      const value = Number(simpleMarks);

      if (simpleMarks === '' || !(value >= 0 && value <= assignment.maxMarks && Number.isInteger(value * 2))) {
        toast.error(`Use 0 to ${assignment.maxMarks}, whole or half marks.`);
        return;
      }
    }

    setSaving(true);

    try {
      seen.current = await gradeSubmission(row.submissionId as string, {
        ...(sections.length
          ? { sections: sectionGrades() }
          : { marks: Number(simpleMarks) }),
        feedback: feedback.trim(),
        release,
        attempt: row.attempt,
        seen: seen.current,
      });
      toast.success(release ? 'Marks given to the student' : 'Saved. The student does not see it yet.');
      onSaved(release && !graded);
    } catch (err) {
      toast.error(apiError(err, 'Unable to save the marks.'));
    } finally {
      setSaving(false);
    }
  }

  async function restore() {
    if (!window.confirm('Undo the cancellation? The work waits for marks again.')) return;

    setSaving(true);

    try {
      await restoreSubmission(row.submissionId as string);
      toast.success('Cancellation undone');
      onSaved(false);
    } catch (err) {
      toast.error(apiError(err, 'Unable to undo it.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className={`${card} flex flex-wrap items-center gap-3 p-4 sm:p-5`}>
        <Avatar userId={row.userId} name={row.fullName} avatar={row.avatar} size={46} />
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="font-display text-lg font-extrabold text-slate-900">{row.fullName}</h2>
          <p className="text-xs text-slate-500">
            {row.studentId}
            {row.submitted && ` · Sent ${formatDhaka(row.submittedAt)}`}
          </p>
        </div>
        {row.late && <Pill tone="late">Late</Pill>}
        {row.attempt > 1 && <Pill tone="waiting">Version {row.attempt}</Pill>}
        {row.submitted && !row.cancelled && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setAsking('return')} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <FiCornerUpLeft aria-hidden="true" /> Send back
            </button>
            <button type="button" onClick={() => setAsking('cancel')} className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50">
              <FiAlertTriangle aria-hidden="true" /> AI found
            </button>
          </div>
        )}
      </div>

      {!row.submitted && (
        <p className={`${card} p-10 text-center text-sm text-slate-500`}>
          {row.started ? 'This student is writing but has not submitted yet.' : 'This student has not submitted anything yet.'}
        </p>
      )}

      {row.cancelled && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border-2 border-red-600 bg-red-50 p-5 text-sm leading-6 text-red-800">
          <div className="min-w-0 flex-1 basis-60">
            <p className="font-bold text-red-700">Cancelled for AI-written answers (0 marks)</p>
            <p className="mt-1 whitespace-pre-line">{row.cancelled.reason}</p>
            {row.cancelled.sectionIds.length > 0 && (
              <p className="mt-1">Found in: {sections.filter((s) => row.cancelled!.sectionIds.includes(s.id)).map((s) => s.title).join(', ')}</p>
            )}
          </div>
          <button type="button" onClick={() => void restore()} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-60">
            <FiRotateCcw aria-hidden="true" /> Undo
          </button>
        </div>
      )}

      {row.returnedAt && !graded && (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-800">
          Sent back, waiting for a new version. <strong>Your note:</strong> {row.returnNote}
        </p>
      )}

      {row.submitted && sections.map((section, index) => (
        <section key={section.id} className={card} data-testid="grade-section">
          <div className="border-b border-slate-200 bg-[#F5F8FB] px-5 py-4">
            <h3 className="font-bold text-[#263D55]">{index + 1}. {section.title}</h3>
            {section.question && (
              <details className="mt-1 text-sm text-slate-600">
                <summary className="cursor-pointer text-xs font-bold text-[#3A5A78]">Show the question</summary>
                <p className="mt-2 whitespace-pre-line leading-6">{section.question}</p>
              </details>
            )}
          </div>

          <div className="p-5"><SectionAnswerView section={section} answer={row.answers[section.id]} /></div>

          {!row.cancelled && (
            <div className="grid gap-4 border-t border-slate-100 bg-slate-50/60 p-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
              {section.marks > 0 ? (
                <div>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-600">Marks</span>
                    <span className="flex items-center gap-2">
                      <input id={`grade-${section.id}`} type="number" inputMode="decimal" min={0} max={section.marks} step={0.5} value={marks[section.id]} onChange={(e) => change(() => setMarks({ ...marks, [section.id]: e.target.value }))} className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center text-base font-bold outline-hidden focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10" />
                      <span className="text-sm font-bold text-slate-500">/ {section.marks}</span>
                    </span>
                  </label>
                  <button type="button" onClick={() => change(() => setMarks({ ...marks, [section.id]: String(section.marks) }))} className="mt-2 text-xs font-bold text-[#3A5A78] hover:underline">Full marks</button>
                </div>
              ) : (
                <p className="text-xs font-bold text-slate-500">No marks for this section</p>
              )}
              <Comment label="Comment for the student" value={comments[section.id]} onChange={(value) => change(() => setComments({ ...comments, [section.id]: value }))} />
            </div>
          )}
        </section>
      ))}

      {row.submitted && !sections.length && (
        <section className={`${card} p-5`}><SimpleWork item={row} /></section>
      )}

      {row.history.length > 0 && (
        <details className={card} data-testid="history">
          <summary className="cursor-pointer px-5 py-4 text-sm font-bold text-[#3A5A78]">Older versions ({row.history.length})</summary>
          <ul className="divide-y divide-slate-200 border-t border-slate-100">
            {row.history.map((version) => (
              <li key={version.attempt} className="space-y-4 p-5">
                <p className="text-xs font-bold text-slate-500">Version {version.attempt} · {formatDhaka(version.submittedAt)}{version.late && ' · late'}</p>
                {sections.length ? sections.map((s) => (
                  <div key={s.id}>
                    <p className="mb-2 text-sm font-bold text-slate-700">{s.title}</p>
                    <SectionAnswerView section={s} answer={version.answers[s.id]} />
                  </div>
                )) : <SimpleWork item={version} />}
              </li>
            ))}
          </ul>
        </details>
      )}

      {row.submitted && !row.cancelled && (
        <>
          <section className={`${card} p-5`}>
            <Comment label="Overall feedback" value={feedback} onChange={(value) => change(() => setFeedback(value))} />
          </section>

          <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            {sections.length ? (
              <p className="text-sm text-slate-600">
                <span className="font-display text-2xl font-extrabold text-[#263D55]" data-testid="grade-total">{total}</span> / {assignment.maxMarks}
                {open.length > 0 && <span className="ml-3 text-xs font-semibold text-amber-700">{open.length} section{open.length > 1 ? 's' : ''} without marks</span>}
              </p>
            ) : (
              <label className="flex items-center gap-2 text-sm font-bold text-slate-600">
                Marks
                <input type="number" inputMode="decimal" min={0} max={assignment.maxMarks} step={0.5} value={simpleMarks} onChange={(e) => change(() => setSimpleMarks(e.target.value))} className="w-24 rounded-xl border border-slate-200 px-3 py-2.5 text-center text-base outline-hidden focus:border-[#3A5A78]" />
                / {assignment.maxMarks}
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              {sections.length > 0 && !graded && (
                <button type="button" onClick={() => void save(false)} disabled={saving} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                  <FiSave aria-hidden="true" /> Save for later
                </button>
              )}
              <button type="button" onClick={() => void save(true)} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60">
                <FiCheck aria-hidden="true" /> {saving ? 'Saving...' : graded ? 'Update marks' : 'Give marks & next'}
              </button>
            </div>
          </div>
        </>
      )}

      {asking && (
        <ReasonModal
          kind={asking}
          name={row.fullName}
          sections={sections}
          submissionId={row.submissionId as string}
          before={keepTyped}
          onClose={() => setAsking(null)}
          onDone={() => {
            setAsking(null);
            onSaved(false);
          }}
        />
      )}
    </div>
  );
}
