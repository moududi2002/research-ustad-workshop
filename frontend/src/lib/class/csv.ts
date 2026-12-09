// frontend/src/lib/class/csv.ts
//
// CSV download that opens correctly in Excel (Bangla names too).

// Text starting with = + - @ would run as a formula in a spreadsheet.
export function csvCell(value: string | number | null): string {
  let text = value === null ? '' : String(value);

  if (/^[=+\-@\t\r]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;

  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function downloadCsv(filename: string, rows: (string | number | null)[][]) {
  // BOM so Excel reads UTF-8.
  const csv = '﻿' + rows.map((line) => line.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}