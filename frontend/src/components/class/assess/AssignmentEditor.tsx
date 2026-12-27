// frontend/src/components/class/assess/AssignmentEditor.tsx
//
// Create or edit an assignment: details, the instruction PDF and the sections.

'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiMonitor, FiPlus } from 'react-icons/fi';

import { ASSIGNMENT_TEMPLATES } from '@/lib/class/assignmentTemplates';
import { apiError } from '@/lib/class/classApi';
import {
  ASSIGNMENT_TYPES,
  saveAssignment,
  type AssignmentType,
  type ManagedAssignment,
  type ManagedAssignments,
  type PublishStatus,
  type SectionBody,
} from '@/lib/class/classAssessApi';
import type { FileInfo } from '@/lib/class/classFilesApi';
import { fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import { useClassUser } from '../shared/ClassGuard';
import FileUploader from '../shared/FileUploader';
import { Field, FormButtons, FormError, inputClass } from '../shared/ModalFrame';
import AssignmentPreview from './AssignmentPreview';
import SectionEditor, { emptySection } from './SectionEditor';
import TeacherPicker from './TeacherPicker';

const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6';

// Seven days from today, 11:59 PM in Dhaka.
const inSevenDays = () =>
  `${toDhakaInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()).slice(0, 10)}T23:59`;

export default function AssignmentEditor({
  data,
  assignment,
  onClose,
  onSaved,
}: {
  data: ManagedAssignments;
  assignment: ManagedAssignment | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const user = useClassUser();
  const isAdmin = user.role !== 'teacher';
  const locked = (assignment?.submissionCount ?? 0) > 0;

  const [title, setTitle] = useState(assignment?.title ?? '');
  const [instructions, setInstructions] = useState(assignment?.instructions ?? '');
  const [file, setFile] = useState<FileInfo | null>(assignment?.instructionFile ?? null);
  const [sessionId, setSessionId] = useState(assignment?.sessionId ?? '');
  const [teacherIds, setTeacherIds] = useState<string[]>(assignment?.teacherIds ?? []);
  const [dueAt, setDueAt] = useState(toDhakaInput(assignment?.dueAt));
  const [allowLate, setAllowLate] = useState(assignment?.allowLate ?? false);
  const [noAi, setNoAi] = useState(assignment?.noAi ?? true);
  const [maxAttempts, setMaxAttempts] = useState(String(assignment?.maxAttempts ?? 0));
  const [status, setStatus] = useState<PublishStatus>(assignment?.status ?? 'draft');
  const [bySection, setBySection] = useState(assignment ? assignment.sections.length > 0 : true);
  const [sections, setSections] = useState<SectionBody[]>(
    assignment?.sections.length
      ? assignment.sections.map((s) => ({ ...s, table: s.table ?? null }))
      : [emptySection()],
  );
  const [type, setType] = useState<AssignmentType>(assignment?.type ?? 'any');
  const [maxMarks, setMaxMarks] = useState(String(assignment?.maxMarks ?? 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(false);

  const total = sections.reduce((sum, s) => sum + (s.marks || 0), 0);
  // Teachers already on it stay in the list even after leaving the batch.
  const teachers = [
    ...data.teachers,
    ...(assignment?.teacherIds ?? [])
      .map((id, i) => ({ id, name: assignment!.teacherNames[i] }))
      .filter((t) => !data.teachers.some((x) => x.id === t.id)),
  ];
  const ofClass = (id: string) => data.sessions.find((s) => s.id === id)?.teacherIds ?? [];
  // What the server will do for a teacher: they and the teachers of the class.
  const shared = isAdmin
    ? teacherIds
    : [...new Set([user.id, ...teacherIds, ...ofClass(sessionId)])];

  // The teachers of the class are selected automatically; those added by hand stay.
  function chooseClass(id: string) {
    const before = ofClass(sessionId);

    setSessionId(id);
    setTeacherIds((list) => [...new Set([...list.filter((t) => !before.includes(t)), ...ofClass(id)])]);
  }

  function loadTemplate(key: string) {
    const template = ASSIGNMENT_TEMPLATES.find((t) => t.key === key);

    if (!template) return;

    const started = sections.some((s) => s.title.trim() || s.question.trim());

    if (started && !window.confirm('Replace the sections you have now?')) return;

    setSections(structuredClone(template.sections));
    if (!title.trim()) setTitle(template.title);
    if (!instructions.trim()) setInstructions(template.instructions);
  }

  function move(index: number, step: -1 | 1) {
    setSections((list) => {
      const next = [...list];

      [next[index], next[index + step]] = [next[index + step], next[index]];

      return next;
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    const due = fromDhakaInput(dueAt);

    if (!due) return setError('Choose the due date and time.');

    if (bySection) {
      const open = sections.findIndex(
        (s) => s.text === 'off' && s.link === 'off' && !s.files.length && !s.table,
      );

      if (open >= 0) return setError(`Section ${open + 1}: choose how students answer.`);
      if (total < 1) return setError('Give marks to at least one section.');
    }

    setSaving(true);
    setError('');

    try {
      await saveAssignment(data.batch.id, assignment?.id ?? null, {
        title: title.trim(),
        instructions: instructions.trim(),
        instructionFileId: file?.id ?? null,
        dueAt: due,
        maxMarks: bySection ? total : Number(maxMarks),
        allowLate,
        noAi,
        // The type is locked once students have submitted.
        ...(locked ? {} : { type: bySection ? 'any' : type }),
        sections: bySection
          ? sections.map((s) => ({
              ...s,
              table: s.table ? { ...s.table, columns: s.table.columns.filter((c) => c.trim()) } : null,
            }))
          : [],
        maxAttempts: Number(maxAttempts),
        status,
        sessionId: sessionId || null,
        ...(isAdmin ? { teacherIds } : {}),
      });

      toast.success(assignment ? 'Assignment updated' : 'Assignment created');
      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the assignment.'));
      setSaving(false);
    }
  }

  // The form keeps everything while the preview is open.
  if (preview) {
    return (
      <AssignmentPreview
        source={{
          title,
          instructions,
          instructionFile: file,
          className: data.sessions.find((s) => s.id === sessionId)?.title ?? null,
          dueAt: fromDhakaInput(dueAt) ?? new Date().toISOString(),
          maxMarks: total,
          allowLate,
          noAi,
          maxAttempts: Number(maxAttempts),
          sections,
        }}
        onClose={() => setPreview(false)}
      />
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl space-y-5">
      <button type="button" onClick={onClose} className="inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
        <FiArrowLeft aria-hidden="true" /> All assignments
      </button>
      <h1 className="font-display text-2xl font-extrabold text-[#263D55]">{assignment ? 'Edit assignment' : 'New assignment'}</h1>

      {locked && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Students have already submitted. You can correct the wording and the dates, but not the marks or the answer fields.
        </p>
      )}

      {bySection && !locked && (
        <div className={card}>
          <Field label="Start from a ready-made assignment (optional)">
            <select value="" onChange={(e) => loadTemplate(e.target.value)} className={inputClass}>
              <option value="">Choose...</option>
              {ASSIGNMENT_TEMPLATES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
          </Field>
        </div>
      )}

      <div className={`${card} grid gap-4 sm:grid-cols-2`}>
        <Field label="Title *" className="sm:col-span-2">
          <input required minLength={3} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Instructions" className="sm:col-span-2">
          <textarea rows={4} maxLength={5000} value={instructions} onChange={(e) => setInstructions(e.target.value)} className={inputClass} />
        </Field>

        <div className="sm:col-span-2" data-testid="instruction-upload">
          <p className="mb-2 text-sm font-semibold text-slate-700">Instruction PDF (students can open it inside the assignment)</p>
          <FileUploader purpose="assignment_instruction" context={{ batchId: data.batch.id }} value={file} onChange={setFile} label="Upload PDF" />
        </div>

        <Field label="Class">
          <select value={sessionId} onChange={(e) => chooseClass(e.target.value)} className={inputClass}>
            <option value="">No class</option>
            {data.sessions.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </Field>

        <TeacherPicker teachers={teachers} selected={shared} onChange={isAdmin ? setTeacherIds : undefined} />

        <div>
          <Field label="Due (Dhaka time) *">
            <input required type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className={inputClass} />
          </Field>
          <button type="button" onClick={() => setDueAt(inSevenDays())} className="mt-1.5 text-xs font-bold text-[#3A5A78] hover:underline">7 days from now, 11:59 PM</button>
        </div>

        <Field label="Attempts allowed">
          <select value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} className={inputClass}>
            <option value="0">Unlimited (until marked)</option>
            {[1, 2, 3, 5, 10].map((n) => (
              <option key={n} value={n}>{n === 1 ? '1 attempt (no resubmission)' : `${n} attempts`}</option>
            ))}
          </select>
        </Field>

        <label className="flex items-start gap-3 rounded-xl bg-[#F5F8FB] p-4 text-sm text-slate-700">
          <input type="checkbox" checked={allowLate} onChange={(e) => setAllowLate(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#3A5A78]" />
          <span>Accept late submissions<span className="block text-xs text-slate-500">Late work is marked &quot;late&quot; for you.</span></span>
        </label>

        <label className="flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-900">
          <input type="checkbox" checked={noAi} onChange={(e) => setNoAi(e.target.checked)} className="mt-0.5 h-4 w-4 accent-red-600" />
          <span>AI-written answers are not allowed<span className="block text-xs text-red-800">Students see a red warning and must agree before they submit.</span></span>
        </label>

        <Field label="How is it answered?" className="sm:col-span-2">
          <select value={bySection ? 'sections' : 'simple'} disabled={locked} onChange={(e) => setBySection(e.target.value === 'sections')} className={inputClass}>
            <option value="sections">Section by section (each question has its own answer and marks)</option>
            <option value="simple">One simple answer</option>
          </select>
        </Field>

        {!bySection && (
          <>
            <Field label="Full marks *">
              <input required type="number" min={1} max={1000} value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} className={inputClass} />
            </Field>
            <Field label="What students hand in">
              <select value={type} disabled={locked} onChange={(e) => setType(e.target.value as AssignmentType)} className={inputClass}>
                {ASSIGNMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <span className="mt-1 block text-xs text-slate-500">{ASSIGNMENT_TYPES.find((t) => t.value === type)?.hint}</span>
            </Field>
          </>
        )}
      </div>

      {bySection && (
        <>
          {sections.map((section, index) => (
            <SectionEditor
              key={section.id ?? index}
              section={section}
              index={index}
              count={sections.length}
              locked={locked}
              onChange={(next) => setSections((list) => list.map((s, i) => (i === index ? next : s)))}
              onMove={(step) => move(index, step)}
              onCopy={() =>
                setSections((list) => [
                  ...list.slice(0, index + 1),
                  // A copy is a new section: no old ids.
                  { ...structuredClone(section), id: undefined, files: section.files.map((f) => ({ ...f, id: undefined })) },
                  ...list.slice(index + 1),
                ])
              }
              onRemove={() => setSections((list) => list.filter((_, i) => i !== index))}
            />
          ))}

          {!locked && sections.length < 15 && (
            <button type="button" onClick={() => setSections((list) => [...list, emptySection()])} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#3A5A78]/40 bg-white p-4 text-sm font-bold text-[#3A5A78] hover:bg-[#F5F8FB]">
              <FiPlus aria-hidden="true" /> Add a section
            </button>
          )}
        </>
      )}

      <FormError message={error} />

      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-bold text-[#263D55]" data-testid="total">Total: {bySection ? total : maxMarks || 0} marks</p>
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as PublishStatus)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-hidden">
            <option value="draft">Draft (hidden from students)</option>
            <option value="published">Published</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-3">
          {bySection && (
            <button type="button" onClick={() => setPreview(true)} className="inline-flex items-center gap-2 rounded-xl border border-[#3A5A78] px-5 py-3 text-sm font-bold text-[#3A5A78] hover:bg-[#F5F8FB]">
              <FiMonitor aria-hidden="true" /> Preview
            </button>
          )}
          <FormButtons onClose={onClose} saving={saving} label={assignment ? 'Save changes' : 'Create assignment'} />
        </div>
      </div>
    </form>
  );
}
