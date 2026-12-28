// frontend/src/components/class/student/StudentAssignmentPage.tsx
//
// A section by section assignment on its own page: every question with its
// answer right below it. Answers are saved while the student works; the
// teacher gets them only after Submit.

'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiAlertCircle, FiArrowLeft, FiCheck, FiCheckCircle, FiCloud, FiFileText, FiRefreshCw, FiSend } from 'react-icons/fi';

import { missingInSection } from '@/lib/class/assignmentSections';
import { apiError } from '@/lib/class/classApi';
import {
  getStudentAssignment,
  submitSections,
  type StudentAssignmentDetail,
} from '@/lib/class/classAssessApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import AiWarning, { AiPromise } from '../assess/AiWarning';
import { ErrorBox, Pill } from '../assess/AssessUi';
import SectionAnswerView from '../assess/SectionAnswerView';
import { useNamedAddress } from '@/lib/class/useNamedAddress';
import ClassShell from '../shared/ClassShell';
import FileDownloadButton from '../shared/FileDownloadButton';
import SectionInput from './SectionInput';
import { STUDENT_NAV } from './studentNav';
import { useAssignmentDraft } from './useAssignmentDraft';

const anchor = (id: string) => `section-${id}`;

const jumpTo = (id: string) =>
  document.getElementById(anchor(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

function timeLeft(dueAt: string): string {
  const minutes = Math.floor((new Date(dueAt).getTime() - Date.now()) / 60000);

  if (minutes <= 0) return '';

  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);

  if (days) return `${days} day${days > 1 ? 's' : ''}${hours ? ` ${hours} h` : ''} left`;
  if (hours) return `${hours} h ${minutes % 60} min left`;

  return `${minutes} min left`;
}

export function AssignmentWork({
  assignment,
  onChanged,
  demo = false,
}: {
  assignment: StudentAssignmentDetail;
  onChanged?: (next: StudentAssignmentDetail) => void;
  // Preview for teachers and Admins: nothing is saved or sent.
  demo?: boolean;
}) {
  const { sections, submission: sub, review } = assignment;
  const editing = assignment.canSubmit;
  const draft = useAssignmentDraft(assignment.id, assignment.answers, demo);
  const [agree, setAgree] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  // Any change since the last time the work was sent.
  const [touched, setTouched] = useState(assignment.unsent);

  useEffect(() => {
    if (draft.answers !== assignment.answers) setTouched(true);
  }, [draft.answers, assignment.answers]);

  const missing = sections
    .map((section) => ({ section, items: missingInSection(section, draft.answers[section.id]) }))
    .filter((entry) => entry.items.length > 0);
  const open = new Set(missing.map((entry) => entry.section.id));
  const left = timeLeft(assignment.dueAt);
  const cancelled = sub?.cancelled ?? null;

  async function submit() {
    if (sending || demo) return;

    setSending(true);
    setError('');

    try {
      if (!(await draft.save())) {
        setError('Some answers are not saved yet. Check your internet and try again.');
        return;
      }

      const next = await submitSections(assignment.id, agree);

      toast.success(sub ? 'New version sent' : 'Assignment submitted');
      onChanged?.(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(apiError(err, 'Unable to submit. Please try again.'));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
        {assignment.className && <p className="text-xs font-bold uppercase tracking-wider text-[#3A5A78]">{assignment.className}</p>}
        <h1 className="mt-1 font-display text-xl font-extrabold text-[#263D55] sm:text-2xl">{assignment.title}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-600">
          {cancelled ? <Pill tone="missed">Cancelled</Pill> : <Pill tone={assignment.state} />}
          {sub?.late && <Pill tone="late">Late</Pill>}
          <span>Due {formatDhaka(assignment.dueAt)}</span>
          {left && editing && <span className="font-bold text-amber-700">{left}</span>}
          <span>{assignment.maxMarks} marks</span>
          {typeof assignment.attemptsLeft === 'number' && <span>{assignment.attemptsLeft} {assignment.attemptsLeft === 1 ? 'attempt' : 'attempts'} left</span>}
        </p>

        {assignment.overdue && assignment.allowLate && editing && (
          <p className="mt-2 text-sm font-semibold text-amber-700">The due time is over. You can still send it, it will be marked late.</p>
        )}

        {assignment.instructions && <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">{assignment.instructions}</p>}

        {assignment.instructionFile && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-[#F5F8FB] px-4 py-3" data-testid="instruction-file">
            <FiFileText aria-hidden="true" size={20} className="shrink-0 text-[#3A5A78]" />
            <span className="min-w-0 flex-1 basis-40">
              <span className="block text-sm font-bold text-[#263D55]">Assignment instructions (PDF)</span>
              <span className="block truncate text-xs text-slate-500">{assignment.instructionFile.name}</span>
            </span>
            <FileDownloadButton file={assignment.instructionFile} />
          </div>
        )}
      </header>

      {assignment.noAi && !cancelled && assignment.state !== 'graded' && <AiWarning />}

      {cancelled && (
        <div role="alert" className="rounded-2xl border-2 border-red-600 bg-red-50 p-5 text-sm leading-6 text-red-800">
          <p className="font-display text-base font-extrabold text-red-700">Your assignment was cancelled (0 marks)</p>
          <p className="mt-1">An AI-written answer was found.</p>
          <p className="mt-2 whitespace-pre-line"><strong>Teacher:</strong> {cancelled.reason}</p>
          {cancelled.sectionIds.length > 0 && (
            <p className="mt-2"><strong>Found in:</strong> {sections.filter((s) => cancelled.sectionIds.includes(s.id)).map((s) => s.title).join(', ')}</p>
          )}
        </div>
      )}

      {assignment.state === 'returned' && sub && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm leading-6 text-rose-800" data-testid="return-note">
          <p className="font-bold">Your teacher sent this back for changes</p>
          <p className="mt-1 whitespace-pre-line">{sub.returnNote}</p>
          <p className="mt-2 text-xs">Make the changes and press Submit again.</p>
        </div>
      )}

      {assignment.state === 'graded' && !cancelled && sub && (
        <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5" data-testid="grade">
          <p className="font-display text-3xl font-extrabold text-emerald-800">{sub.marks}<span className="text-base text-emerald-700"> / {assignment.maxMarks}</span></p>
          <p className="min-w-0 flex-1 basis-60 whitespace-pre-line text-sm leading-6 text-emerald-900">{sub.feedback || 'Your work is marked. See the comments under each answer.'}</p>
        </div>
      )}

      {assignment.state === 'submitted' && (
        <div className={`flex items-start gap-3 rounded-2xl border p-5 text-sm leading-6 ${touched && editing ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-indigo-200 bg-indigo-50 text-indigo-900'}`}>
          {touched && editing ? <FiAlertCircle aria-hidden="true" className="mt-1 shrink-0" /> : <FiCheckCircle aria-hidden="true" className="mt-1 shrink-0" />}
          <p>
            <strong>Submitted {formatDhaka(sub?.submittedAt)}.</strong>{' '}
            {touched && editing
              ? 'You changed something after that. Send it again, or your teacher will see the old version.'
              : editing
                ? 'You can still change it and send a new version until it is marked.'
                : 'Your teacher will read it.'}
          </p>
        </div>
      )}

      {assignment.state === 'missed' && (
        <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">The due date is over and this assignment does not accept late work.</p>
      )}

      {/* Where am I, and is it saved? */}
      <nav aria-label="Sections" className="sticky top-16 z-20 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-soft backdrop-blur-sm lg:top-3">
        <div className="flex items-center gap-3">
          <ol className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-0.5">
            {sections.map((section, index) => {
              const done = editing && !open.has(section.id);

              return (
                <li key={section.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => jumpTo(section.id)}
                    title={section.title}
                    aria-label={`${index + 1}. ${section.title}${done ? ' (complete)' : ''}`}
                    className={`grid h-8 w-8 place-items-center rounded-full text-sm sm:h-9 sm:w-9 font-extrabold ${done ? 'bg-emerald-600 text-white' : 'bg-[#F5F8FB] text-[#3A5A78] ring-1 ring-slate-200 hover:bg-slate-100'}`}
                  >
                    {done ? <FiCheck aria-hidden="true" /> : index + 1}
                  </button>
                </li>
              );
            })}
          </ol>

          {editing && (
            <p aria-live="polite" data-testid="save-state" className={`flex shrink-0 items-center gap-1.5 text-xs font-bold ${draft.error ? 'text-red-600' : draft.unsaved ? 'text-amber-700' : 'text-emerald-700'}`}>
              {draft.saving.length ? <FiRefreshCw aria-hidden="true" className="animate-spin" /> : <FiCloud aria-hidden="true" />}
              {draft.saving.length ? 'Saving...' : draft.error ? 'Not saved' : draft.unsaved ? 'Unsaved' : 'All saved'}
            </p>
          )}
        </div>
        {draft.error && <p role="alert" className="mt-2 text-xs font-semibold text-red-600">{draft.error}</p>}
      </nav>

      {sections.map((section, index) => {
        const note = review?.[section.id];
        const showMarks = note && note.marks !== null;

        return (
          <section key={section.id} id={anchor(section.id)} aria-labelledby={`${anchor(section.id)}-title`} className="scroll-mt-36 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft lg:scroll-mt-24">
            <div className="border-b border-slate-200 bg-[#F5F8FB] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <h2 id={`${anchor(section.id)}-title`} className="font-display text-lg font-extrabold text-[#263D55]">
                  <span className="mr-2 text-[#3A5A78]/60">{index + 1}.</span>{section.title}
                </h2>
                {section.marks > 0 && (
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${showMarks ? 'bg-emerald-600 text-white' : 'bg-white text-[#3A5A78] ring-1 ring-slate-200'}`}>
                    {showMarks ? `${note.marks} / ${section.marks}` : `${section.marks} mark${section.marks > 1 ? 's' : ''}`}
                  </span>
                )}
              </div>
              {section.question && <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">{section.question}</p>}
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              {note?.feedback && (
                <div className="rounded-xl border-l-4 border-amber-400 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                  <p className="font-bold">Teacher&apos;s comment</p>
                  <p className="mt-1 whitespace-pre-line">{note.feedback}</p>
                </div>
              )}

              {editing ? (
                <SectionInput assignmentId={assignment.id} section={section} draft={draft} demo={demo} />
              ) : (
                <SectionAnswerView section={section} answer={assignment.answers[section.id]} />
              )}
            </div>
          </section>
        );
      })}

      {editing && (
        <section aria-label="Submit" className="space-y-4 rounded-2xl border-2 border-[#3A5A78] bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-lg font-extrabold text-[#263D55]">{sub ? 'Send a new version' : 'Submit your assignment'}</h2>

          {missing.length > 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" data-testid="missing">
              <p className="font-bold">Before you can submit:</p>
              <ul className="mt-2 space-y-2">
                {missing.map(({ section, items }) => (
                  <li key={section.id}>
                    <button type="button" onClick={() => jumpTo(section.id)} className="text-left leading-6 hover:underline">
                      <strong>{section.title}:</strong> {items.join(', ')}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><FiCheckCircle aria-hidden="true" /> Every section is complete.</p>
          )}

          {assignment.noAi && <AiPromise checked={agree} onChange={setAgree} />}
          <ErrorBox message={error} />

          <button
            type="button"
            onClick={() => void submit()}
            disabled={demo || sending || missing.length > 0 || (assignment.noAi && !agree)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3A5A78] px-6 py-4 text-base font-bold text-white hover:bg-[#263D55] disabled:bg-slate-200 disabled:text-slate-500"
          >
            <FiSend aria-hidden="true" /> {sending ? 'Sending...' : sub ? 'Send new version' : 'Submit assignment'}
          </button>
          <p className="text-center text-xs text-slate-500">{demo ? 'Submit is off in the preview.' : 'Saving keeps your work here. Your teacher sees it only after you press Submit.'}</p>
        </section>
      )}
    </div>
  );
}

export default function StudentAssignmentPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const [assignment, setAssignment] = useState<StudentAssignmentDetail | null>(null);
  const [error, setError] = useState('');
  // A new number starts the form again with what the server has.
  const [round, setRound] = useState(0);

  useNamedAddress(assignmentId, assignment?.slug);

  const show = useCallback((next: StudentAssignmentDetail) => {
    // The answer after a submit has no names for the links: keep them.
    setAssignment((old) => ({ slug: old?.slug, batchSlug: old?.batchSlug, ...next }));
    setRound((n) => n + 1);
  }, []);

  useEffect(() => {
    getStudentAssignment(assignmentId)
      .then(show)
      .catch((err) => setError(apiError(err, 'Unable to open this assignment.')));
  }, [assignmentId, show]);

  return (
    <ClassShell nav={STUDENT_NAV}>
      <Link
        href={assignment ? `/class/student/courses/${assignment.batchSlug ?? assignment.batchId}/work?tab=assignments` : '/class/student'}
        className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]"
      >
        <FiArrowLeft aria-hidden="true" /> {assignment ? 'All assignments' : 'My courses'}
      </Link>

      <ErrorBox message={error} />

      {!assignment && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw aria-hidden="true" className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {assignment && assignment.sections.length > 0 && <AssignmentWork key={round} assignment={assignment} onChanged={show} />}

      {assignment && assignment.sections.length === 0 && (
        <p className="text-sm text-slate-600">Open this assignment from the list of all assignments.</p>
      )}
    </ClassShell>
  );
}
