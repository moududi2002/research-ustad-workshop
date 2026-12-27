// frontend/src/components/class/shared/MatrixTable.tsx
//
// A filled-in table (literature review matrix) as plain rows and columns.
// Rows without any answer are left out, so it grows while a student writes.

import type { SectionTable } from '@/lib/class/classAssessApi';

const cell = 'border border-slate-300 px-3 py-2.5 align-top';

export const hasAnswer = (cells: string[]) => cells.some((c) => c.trim());

export default function MatrixTable({ table, rows }: { table: SectionTable; rows: string[][] }) {
  return (
    <div className="overflow-x-auto" data-testid="matrix-table">
      <table className="w-full border-collapse bg-white text-left text-[13px] leading-5">
        <thead className="bg-[#263D55] text-xs text-white">
          <tr>
            <th scope="col" className={`${cell} whitespace-nowrap`}>{table.rowLabel}</th>
            {table.columns.map((column, i) => (
              <th key={i} scope="col" className={cell}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, row) =>
            hasAnswer(cells) ? (
              <tr key={row} className="even:bg-[#F5F8FB]">
                <th scope="row" className={`${cell} text-center font-bold text-[#3A5A78]`}>{row + 1}</th>
                {cells.map((text, i) => (
                  <td key={i} className={`${cell} min-w-28 whitespace-pre-line wrap-anywhere text-slate-700`}>
                    {text.trim() || <span className="text-slate-300">—</span>}
                  </td>
                ))}
              </tr>
            ) : null,
          )}
        </tbody>
      </table>
    </div>
  );
}
