// frontend/src/components/class/assess/AssignmentPreview.tsx
//
// Shows Admins and teachers the page a student gets. They can type in it to
// try it out: nothing is saved or sent.

'use client';

import { useEffect, useState } from 'react';
import { FiArrowLeft, FiEye } from 'react-icons/fi';

import type { AssignmentBody, SectionBody, StudentAssignmentDetail } from '@/lib/class/classAssessApi';
import type { FileInfo } from '@/lib/class/classFilesApi';
import { AssignmentWork } from '../student/StudentAssignmentPage';

export type PreviewSource = Pick<AssignmentBody, 'title' | 'instructions' | 'dueAt' | 'maxMarks' | 'allowLate' | 'noAi' | 'maxAttempts'> & {
  className: string | null;
  instructionFile: FileInfo | null;
  sections: SectionBody[];
};

function asStudent(source: PreviewSource): StudentAssignmentDetail {
  // Sections that are not saved yet have no id.
  const sections = source.sections.map((section, i) => ({
    ...section,
    id: section.id ?? `new-${i}`,
    title: section.title.trim() || `Section ${i + 1}`,
    files: section.files.map((slot, j) => ({ ...slot, id: slot.id ?? `new-${j}` })),
    table: section.table
      ? { ...section.table, columns: section.table.columns.filter((c) => c.trim()) }
      : undefined,
  }));

  return {
    ...source,
    title: source.title.trim() || 'Untitled assignment',
    id: 'preview',
    batchId: '',
    sectionCount: sections.length,
    type: 'any',
    attempts: 0,
    attemptsLeft: source.maxAttempts || null,
    overdue: false,
    state: 'todo',
    canSubmit: true,
    submission: null,
    sections,
    answers: Object.fromEntries(
      sections.map((section) => [
        section.id,
        {
          text: '',
          link: '',
          files: {},
          rows: section.table
            ? Array.from({ length: section.table.rowCount }, () => section.table!.columns.map(() => ''))
            : [],
        },
      ]),
    ),
    review: null,
    draftSavedAt: null,
    unsent: false,
  };
}

export default function AssignmentPreview({ source, onClose }: { source: PreviewSource; onClose: () => void }) {
  const [assignment] = useState(() => asStudent(source));

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="space-y-5" data-testid="assignment-preview">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
        <p className="flex min-w-0 flex-1 basis-60 items-start gap-2.5 text-sm leading-6 text-indigo-900">
          <FiEye aria-hidden="true" className="mt-1 shrink-0" />
          <span><strong>Preview: this is what a student sees.</strong> You can type to try it. Nothing is saved or sent.</span>
        </p>
        <button type="button" onClick={onClose} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#263D55]">
          <FiArrowLeft aria-hidden="true" /> Close preview
        </button>
      </div>

      <AssignmentWork assignment={assignment} demo />
    </div>
  );
}
