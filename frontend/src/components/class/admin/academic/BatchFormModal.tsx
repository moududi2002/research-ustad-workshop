// frontend/src/components/class/admin/academic/BatchFormModal.tsx

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import Avatar from '../../shared/Avatar';

import { apiError } from '@/lib/class/classApi';
import { toDayInput } from '@/lib/class/dhakaTime';
import {
  saveBatch,
  type BatchRow,
  type BatchStatus,
  type TeacherOption,
} from '@/lib/class/classAcademicApi';
import {
  createProgramBatch,
  getPrograms,
  linkBatchProgram,
  syncSummary,
  type ProgramRow,
} from '@/lib/class/classProgramsApi';
import ModalFrame, { Field, FormButtons, FormError, inputClass } from '../../shared/ModalFrame';

export default function BatchFormModal({
  courseId,
  courseTitle,
  batch,
  teachers,
  onClose,
  onSaved,
}: {
  courseId: string;
  courseTitle: string;
  batch: BatchRow | null;
  teachers: TeacherOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(batch?.name ?? '');
  const [code, setCode] = useState(batch?.code ?? '');
  const [status, setStatus] = useState<BatchStatus>(batch?.status ?? 'upcoming');
  const [startDate, setStartDate] = useState(toDayInput(batch?.startDate));
  const [endDate, setEndDate] = useState(toDayInput(batch?.endDate));
  const [capacity, setCapacity] = useState(String(batch?.capacity ?? 0));
  const [autoEnroll, setAutoEnroll] = useState(batch?.autoEnroll ?? false);
  const [teacherIds, setTeacherIds] = useState<string[]>(batch?.teacherIds ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // "Registered students from": a program of the site (workshop / course).
  const [programs, setPrograms] = useState<ProgramRow[] | null>(null);
  const [programKey, setProgramKey] = useState('');
  const [initialProgramKey, setInitialProgramKey] = useState('');

  useEffect(() => {
    let alive = true;

    getPrograms()
      .then((data) => {
        if (!alive) return;

        const current = batch
          ? data.programs.find((program) => program.batches.some((b) => b.id === batch.id))?.key ?? ''
          : '';

        setPrograms(data.programs);
        setProgramKey(current);
        setInitialProgramKey(current);
      })
      .catch(() => {
        // The batch can still be saved without a program.
        if (alive) setPrograms([]);
      });

    return () => {
      alive = false;
    };
  }, [batch]);

  function toggleTeacher(id: string) {
    setTeacherIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');

    try {
      const body = {
        name: name.trim(),
        code: code.trim(),
        status,
        startDate: startDate || null,
        endDate: endDate || null,
        capacity: Number(capacity) || 0,
        autoEnroll,
        teacherIds,
      };

      if (!batch && programKey) {
        // Create + link + enroll everyone who is registered, in one step.
        const result = await createProgramBatch({ ...body, courseId, programKey });

        toast.success(`Batch created · ${syncSummary(result.sync)}`, { duration: 6000 });
      } else {
        const saved = await saveBatch(batch?.id ?? null, batch ? body : { ...body, courseId });

        if (programKey !== initialProgramKey) {
          const sync = await linkBatchProgram(saved.id, programKey || null);

          toast.success(
            programKey ? `Batch saved · ${syncSummary(sync)}` : 'Batch saved · program link removed',
            { duration: 6000 },
          );
        } else {
          toast.success(batch ? 'Batch updated' : 'Batch created');
        }
      }

      onSaved();
    } catch (err) {
      setError(apiError(err, 'Unable to save the batch.'));
      setSaving(false);
    }
  }

  return (
    <ModalFrame
      eyebrow={batch ? 'Edit batch' : `New batch · ${courseTitle}`}
      title={batch ? batch.name : 'Create a batch'}
      onClose={onClose}
      busy={saving}
      wide
      onSubmit={submit}
      footer={<FormButtons onClose={onClose} saving={saving} label={batch ? 'Save changes' : 'Create batch'} />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Batch name *">
          <input required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="Batch 01" className={inputClass} />
        </Field>

        <Field label="Batch code *">
          <input required minLength={2} maxLength={30} value={code} onChange={(e) => setCode(e.target.value)} placeholder="RFC-B01" className={inputClass} />
        </Field>

        <Field label="Start date">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputClass} />
        </Field>

        <Field label="End date">
          <input type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value as BatchStatus)} className={inputClass}>
            <option value="upcoming">Upcoming</option>
            <option value="running">Running</option>
            <option value="completed">Completed</option>
          </select>
        </Field>

        <Field label="Seats (0 = unlimited)">
          <input type="number" min={0} max={100000} value={capacity} onChange={(e) => setCapacity(e.target.value)} className={inputClass} />
        </Field>
      </div>

      {programs && programs.length > 0 && (
        <div className="rounded-2xl border border-[#3A5A78]/25 bg-[#F5F8FB] p-4">
          <Field label="Registered students from">
            <select value={programKey} onChange={(e) => setProgramKey(e.target.value)} className={inputClass}>
              <option value="">None — I will add students myself</option>
              {programs.map((program) => (
                <option key={program.key} value={program.key}>
                  {program.title}{program.shortTitle ? ` · ${program.shortTitle}` : ''} — {program.registered} registered
                </option>
              ))}
            </select>
          </Field>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            {programKey
              ? 'Everyone registered for this program joins the batch automatically — now, and whenever someone new registers. They are added once they create their student account. A student you drop stays dropped.'
              : 'Pick the workshop or course these students registered for, and they are added without any manual work.'}
          </p>
        </div>
      )}

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-[#F5F8FB] p-4 text-sm">
        <input type="checkbox" checked={autoEnroll} onChange={(e) => setAutoEnroll(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#3A5A78]" />
        <span>
          <strong className="text-[#263D55]">Auto-enroll new students</strong>
          <span className="block text-xs leading-5 text-slate-500">
            Every new student who creates an account joins this batch automatically (until the
            batch is full or completed). Use “Registered students from” above to add only the people
            of one program.
          </span>
        </span>
      </label>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Batch teachers</p>
        {teachers.length === 0 ? (
          <p className="rounded-xl bg-[#F5F8FB] p-4 text-xs text-slate-500">
            No Teacher accounts yet. The Super Admin can create them under Users.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {teachers.map((teacher) => (
              <label key={teacher.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm">
                <input type="checkbox" checked={teacherIds.includes(teacher.id)} onChange={() => toggleTeacher(teacher.id)} className="h-4 w-4 accent-[#3A5A78]" />
                <Avatar
                  userId={teacher.id}
                  name={teacher.fullName}
                  avatar={teacher.avatar}
                  size={38}
                />

                <span className="min-w-0">
                  <span className="block truncate font-semibold text-slate-800">
                    {teacher.fullName}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {teacher.email}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      <FormError message={error} />
    </ModalFrame>
  );
}