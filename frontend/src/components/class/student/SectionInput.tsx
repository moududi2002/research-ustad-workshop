// frontend/src/components/class/student/SectionInput.tsx
//
// The answer part of one section: text, table, link and files.

'use client';

import { FiSave, FiUploadCloud } from 'react-icons/fi';

import type { AssignmentSection } from '@/lib/class/classAssessApi';
import FileUploader from '../shared/FileUploader';
import { inputClass } from '../shared/ModalFrame';
import MatrixInput from './MatrixInput';
import { linkKey, textKey, type AssignmentDraft } from './useAssignmentDraft';

const optional = <span className="ml-1.5 font-normal text-slate-400">(optional)</span>;

export default function SectionInput({
  assignmentId,
  section,
  draft,
  demo = false,
}: {
  assignmentId: string;
  section: AssignmentSection;
  draft: AssignmentDraft;
  // Preview for teachers: no real uploads.
  demo?: boolean;
}) {
  const answer = draft.answers[section.id];
  const keys = [textKey(section.id), linkKey(section.id)];
  const changed = keys.some((key) => key in draft.dirty);
  const saving = keys.some((key) => draft.saving.includes(key));
  const typed = section.text !== 'off' || section.link !== 'off';

  return (
    <div className="space-y-5">
      {section.text !== 'off' && (
        <label className="block">
          <span className="mb-2 block text-sm font-bold text-slate-700">Your answer{section.text === 'optional' && optional}</span>
          <textarea
            rows={7}
            maxLength={10000}
            value={answer.text}
            onChange={(e) => draft.setText(section.id, 'text', e.target.value)}
            placeholder="Write your answer here..."
            className={`${inputClass} field-sizing-content max-h-[60vh] min-h-44 text-base! leading-7 sm:text-sm!`}
          />
        </label>
      )}

      {section.link !== 'off' && (
        <label className="block">
          <span className="mb-2 block text-sm font-bold text-slate-700">Link{section.link === 'optional' && optional}</span>
          <input
            type="url"
            inputMode="url"
            maxLength={500}
            placeholder="https://"
            value={answer.link}
            onChange={(e) => draft.setText(section.id, 'link', e.target.value)}
            className={`${inputClass} text-base! sm:text-sm!`}
          />
        </label>
      )}

      {typed && (
        <button
          type="button"
          onClick={() => void draft.save(keys)}
          disabled={!changed || saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:bg-slate-200 disabled:text-slate-500"
        >
          <FiSave aria-hidden="true" />
          {saving ? 'Saving...' : changed || (!answer.text && !answer.link) ? 'Save answer' : 'Saved'}
        </button>
      )}

      {section.table && <MatrixInput section={section} draft={draft} />}

      {section.files.map((slot) => (
        <div key={slot.id} className="rounded-2xl border border-slate-200 p-4" data-testid="file-slot">
          <p className="mb-3 text-sm font-bold text-slate-700">
            {slot.label}
            {!slot.required && optional}
          </p>
          {demo ? (
            <span className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#3A5A78]/50 px-4 py-3 text-sm font-bold text-[#3A5A78]">
              <FiUploadCloud aria-hidden="true" /> {slot.pdfOnly ? 'Upload PDF' : 'Upload file'}
              <span className="font-normal text-slate-500">(off in preview)</span>
            </span>
          ) : (
            <FileUploader
              purpose="assignment_submission"
              context={{ assignmentId }}
              value={answer.files[slot.id]}
              onChange={(file) => void draft.setFile(section.id, slot.id, file)}
              pdfOnly={slot.pdfOnly}
              // The server removes a replaced file when no version needs it.
              deleteOnRemove={false}
              label={slot.pdfOnly ? 'Upload PDF' : 'Upload file'}
            />
          )}
        </div>
      ))}
    </div>
  );
}
