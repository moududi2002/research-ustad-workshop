// frontend/src/components/class/assess/SectionEditor.tsx
//
// One section of an assignment while the teacher builds it.

'use client';

import { FiArrowDown, FiArrowUp, FiCopy, FiPlus, FiTrash2, FiX } from 'react-icons/fi';

import type { AnswerMode, SectionBody } from '@/lib/class/classAssessApi';
import { Field, inputClass } from '../shared/ModalFrame';

export const emptySection = (): SectionBody => ({
  title: '',
  question: '',
  marks: 5,
  text: 'required',
  link: 'off',
  files: [],
  table: null,
});

const iconButton =
  'grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40';

function Mode({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: AnswerMode;
  disabled: boolean;
  onChange: (value: AnswerMode) => void;
}) {
  return (
    <Field label={label}>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as AnswerMode)} className={inputClass}>
        <option value="off">No</option>
        <option value="required">Yes, required</option>
        <option value="optional">Yes, optional</option>
      </select>
    </Field>
  );
}

export default function SectionEditor({
  section,
  index,
  count,
  locked,
  onChange,
  onMove,
  onCopy,
  onRemove,
}: {
  section: SectionBody;
  index: number;
  count: number;
  // Students already handed in: only the wording can change.
  locked: boolean;
  onChange: (next: SectionBody) => void;
  onMove: (step: -1 | 1) => void;
  onCopy: () => void;
  onRemove: () => void;
}) {
  const set = (part: Partial<SectionBody>) => onChange({ ...section, ...part });
  const { table } = section;

  return (
    <fieldset className="rounded-2xl border border-slate-200 bg-white shadow-soft" data-testid="section-editor">
      <legend className="sr-only">Section {index + 1}</legend>
      <div className="flex items-center justify-between gap-3 rounded-t-2xl border-b border-slate-200 bg-[#F5F8FB] px-5 py-3">
        <p className="min-w-0 truncate font-bold text-[#263D55]">Section {index + 1}{section.title && `: ${section.title}`}</p>
        {!locked && (
          <div className="flex shrink-0 gap-1.5">
            <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up" className={iconButton}><FiArrowUp aria-hidden="true" /></button>
            <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Move down" className={iconButton}><FiArrowDown aria-hidden="true" /></button>
            <button type="button" onClick={onCopy} disabled={count >= 15} aria-label="Copy section" className={iconButton}><FiCopy aria-hidden="true" /></button>
            <button type="button" onClick={onRemove} disabled={count === 1} aria-label="Delete section" className={`${iconButton} text-red-600!`}><FiTrash2 aria-hidden="true" /></button>
          </div>
        )}
      </div>

      <div className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
          <Field label="Section title *">
            <input required minLength={2} maxLength={150} value={section.title} onChange={(e) => set({ title: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Marks *">
            <input required type="number" min={0} max={1000} step={1} disabled={locked} value={Number.isNaN(section.marks) ? '' : section.marks} onChange={(e) => set({ marks: e.target.valueAsNumber })} className={inputClass} />
          </Field>
        </div>

        <Field label="Question">
          <textarea rows={5} maxLength={4000} value={section.question} onChange={(e) => set({ question: e.target.value })} className={`${inputClass} leading-6`} />
        </Field>

        <p className="border-t border-slate-100 pt-4 text-sm font-bold text-slate-700">How do students answer?</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Mode label="Written answer" value={section.text} disabled={locked} onChange={(text) => set({ text })} />
          <Mode label="Link (Drive, DOI ...)" value={section.link} disabled={locked} onChange={(link) => set({ link })} />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-700">Files</p>
          {section.files.map((slot, i) => {
            const change = (part: Partial<typeof slot>) =>
              set({ files: section.files.map((f, j) => (j === i ? { ...f, ...part } : f)) });

            return (
              <div key={slot.id ?? i} className="flex flex-wrap items-center gap-3 rounded-xl bg-[#F5F8FB] p-3">
                <input required maxLength={80} aria-label={`Name of file ${i + 1}`} placeholder="For example: Assignment report" value={slot.label} onChange={(e) => change({ label: e.target.value })} className={`${inputClass} min-w-48 flex-1 py-2.5!`} />
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" disabled={locked} checked={slot.required} onChange={(e) => change({ required: e.target.checked })} className="h-4 w-4 accent-[#3A5A78]" /> Required
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" disabled={locked} checked={slot.pdfOnly} onChange={(e) => change({ pdfOnly: e.target.checked })} className="h-4 w-4 accent-[#3A5A78]" /> PDF only
                </label>
                {!locked && (
                  <button type="button" aria-label={`Remove file ${i + 1}`} onClick={() => set({ files: section.files.filter((_, j) => j !== i) })} className={iconButton}><FiX aria-hidden="true" /></button>
                )}
              </div>
            );
          })}
          {!locked && section.files.length < 6 && (
            <button type="button" onClick={() => set({ files: [...section.files, { label: '', required: true, pdfOnly: true }] })} className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#3A5A78]/50 px-4 py-2.5 text-sm font-bold text-[#3A5A78] hover:bg-[#F5F8FB]">
              <FiPlus aria-hidden="true" /> Add a file
            </button>
          )}
        </div>

        <div className="space-y-3">
          <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              disabled={locked}
              checked={table !== null}
              onChange={(e) => set({ table: e.target.checked ? { columns: ['Column 1', 'Column 2'], rowCount: 5, rowLabel: 'Paper' } : null })}
              className="h-4 w-4 accent-[#3A5A78]"
            />
            Table to fill in (literature review matrix)
          </label>

          {table && (
            <div className="grid gap-4 rounded-xl bg-[#F5F8FB] p-4 sm:grid-cols-[1fr_9rem]">
              <Field label="Columns (one on each line)">
                <textarea
                  required
                  rows={Math.max(4, table.columns.length)}
                  value={table.columns.join('\n')}
                  onChange={(e) => {
                    const columns = e.target.value.split('\n').slice(0, 10).map((c) => c.slice(0, 60));

                    // After students handed in, the number of columns stays.
                    if (!locked || columns.length === table.columns.length) set({ table: { ...table, columns } });
                  }}
                  className={inputClass}
                />
              </Field>
              <div className="space-y-4">
                <Field label="Rows">
                  <input required type="number" min={1} max={20} disabled={locked} value={Number.isNaN(table.rowCount) ? '' : table.rowCount} onChange={(e) => set({ table: { ...table, rowCount: e.target.valueAsNumber } })} className={inputClass} />
                </Field>
                <Field label="Name of a row">
                  <input required maxLength={30} value={table.rowLabel} onChange={(e) => set({ table: { ...table, rowLabel: e.target.value } })} className={inputClass} />
                </Field>
              </div>
              {section.files.length > 0 && (
                <p className="text-xs text-slate-500 sm:col-span-2">Students may upload a file of this section instead of filling in the table.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </fieldset>
  );
}
