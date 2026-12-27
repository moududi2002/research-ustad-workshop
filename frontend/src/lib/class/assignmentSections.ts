// frontend/src/lib/class/assignmentSections.ts
//
// What is still missing in a section (the server checks the same again).

import type { AssignmentSection, SectionAnswer } from './classAssessApi';

export const rowIsFull = (cells: string[]) => cells.every((cell) => cell.trim());

export function missingInSection(section: AssignmentSection, answer: SectionAnswer): string[] {
  const missing: string[] = [];

  if (section.text === 'required' && !answer.text.trim()) missing.push('Write your answer');
  if (section.link === 'required' && !answer.link.trim()) missing.push('Add the link');

  for (const slot of section.files) {
    if (slot.required && !answer.files[slot.id]) missing.push(`Upload "${slot.label}"`);
  }

  if (section.table && !section.files.some((slot) => answer.files[slot.id])) {
    const open = answer.rows.flatMap((cells, i) => (rowIsFull(cells) ? [] : [i + 1]));

    if (open.length) {
      missing.push(
        `Fill in every box of ${section.table.rowLabel} ${open.join(', ')}${section.files.length ? ' (or upload the table as a file)' : ''}`,
      );
    }
  }

  return missing;
}
