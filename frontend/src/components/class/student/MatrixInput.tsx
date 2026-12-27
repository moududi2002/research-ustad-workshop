// frontend/src/components/class/student/MatrixInput.tsx
//
// A table the student fills in (literature review matrix). Every row has its
// own Save button and there is one for the whole table. On a phone each row is
// a card that opens and closes, on a wide screen the boxes stand in columns.
// Below them the answers show as a normal table that grows row by row.

'use client';

import { useState } from 'react';
import { FiCheck, FiChevronDown, FiSave } from 'react-icons/fi';

import { rowIsFull } from '@/lib/class/assignmentSections';
import type { AssignmentSection } from '@/lib/class/classAssessApi';
import MatrixTable, { hasAnswer } from '../shared/MatrixTable';
import { rowKey, type AssignmentDraft } from './useAssignmentDraft';

export default function MatrixInput({
  section,
  draft,
}: {
  section: AssignmentSection;
  draft: AssignmentDraft;
}) {
  const table = section.table!;
  const rows = draft.answers[section.id].rows;
  const keys = rows.map((_, i) => rowKey(section.id, i));
  const full = rows.filter(rowIsFull).length;
  const changed = keys.filter((key) => key in draft.dirty);
  const busy = keys.some((key) => draft.saving.includes(key));
  const [open, setOpen] = useState(() => Math.max(0, rows.findIndex((cells) => !rowIsFull(cells))));

  return (
    <div className="space-y-3" data-testid="matrix">
      <p className="text-xs font-semibold text-slate-500">
        {full} of {rows.length} rows complete. Write &quot;Not stated&quot; if the paper does not say it.
      </p>

      <ol className="space-y-3">
        {rows.map((cells, row) => {
          const key = keys[row];
          const isDirty = key in draft.dirty;
          const isSaving = draft.saving.includes(key);
          const done = rowIsFull(cells);
          const filled = cells.filter((c) => c.trim()).length;
          const shown = open === row;

          return (
            <li key={row} className="overflow-hidden rounded-2xl border border-slate-200 bg-white" data-testid={`matrix-row-${row + 1}`}>
              <div className="flex items-center gap-2 bg-[#F5F8FB] px-3 py-2 sm:px-4">
                <button
                  type="button"
                  aria-expanded={shown}
                  onClick={() => setOpen(shown ? -1 : row)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 py-1.5 text-left"
                >
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${done ? 'bg-emerald-600 text-white' : 'bg-white text-[#3A5A78] ring-1 ring-slate-300'}`}>
                    {done ? <FiCheck aria-hidden="true" /> : row + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-[#263D55]">{table.rowLabel} {row + 1}</span>
                    <span className="block truncate text-xs text-slate-500">{cells[0].trim() || `${filled} of ${cells.length} boxes filled`}</span>
                  </span>
                  <FiChevronDown aria-hidden="true" className={`ml-auto shrink-0 text-slate-500 transition ${shown ? 'rotate-180' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => void draft.save([key])}
                  disabled={!isDirty || isSaving}
                  aria-label={`Save ${table.rowLabel} ${row + 1}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#3A5A78] px-3 py-2 text-xs font-bold text-white hover:bg-[#263D55] disabled:bg-slate-200 disabled:text-slate-500"
                >
                  <FiSave aria-hidden="true" />
                  {isSaving ? 'Saving...' : isDirty ? 'Save row' : filled ? 'Saved' : 'Save row'}
                </button>
              </div>

              {shown && (
                <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-3">
                  {table.columns.map((column, i) => (
                    <label key={i} className="block">
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">{column}</span>
                      <textarea
                        rows={3}
                        maxLength={1500}
                        value={cells[i]}
                        onChange={(e) => draft.setCell(section.id, row, i, e.target.value)}
                        className="field-sizing-content max-h-80 min-h-20 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base leading-6 text-slate-900 outline-hidden focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10 sm:text-sm"
                      />
                    </label>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {rows.some(hasAnswer) && (
        <div className="space-y-2 pt-2">
          <p className="text-sm font-bold text-slate-700">Your table</p>
          <MatrixTable table={table} rows={rows} />
        </div>
      )}

      <button
        type="button"
        onClick={() => void draft.save(keys)}
        disabled={!changed.length || busy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#3A5A78] bg-white px-5 py-3 text-sm font-bold text-[#3A5A78] hover:bg-[#F5F8FB] disabled:border-slate-200 disabled:text-slate-400 sm:w-auto"
      >
        <FiSave aria-hidden="true" />
        {busy ? 'Saving...' : changed.length ? 'Save the whole table' : 'Whole table saved'}
      </button>
    </div>
  );
}
