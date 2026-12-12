// frontend/src/components/class/assess/ExamQuestionEditor.tsx
//
// One question inside the exam form. What it shows depends on the type:
// choices for single / multiple / true-false, accepted answers for a short
// answer, and a short note for the written types a teacher marks by hand.

'use client';

import { FiArrowDown, FiArrowUp, FiTrash2 } from 'react-icons/fi';

import { deleteClassFile } from '@/lib/class/classFilesApi';

import {
  QUESTION_TYPE_LABEL,
  type ExamBody,
  type ExamQuestion,
  type ExamQuestionType,
} from '@/lib/class/classAssessApi';
import ClassFileImage from '../shared/ClassFileImage';
import FileUploader from '../shared/FileUploader';
import { inputClass } from '../shared/ModalFrame';

export interface DraftQuestion {
  key: number;
  id?: string;
  type: ExamQuestionType;
  text: string;
  imageUrl: string;
  // An uploaded picture (replaces the link).
  imageFileId: string;
  options: string[];
  correctIndex: number;
  correctIndexes: number[];
  partialCredit: boolean;
  // One accepted answer per line.
  accepted: string;
  language: string;
  explanation: string;
  marks: number;
}

let counter = 0;

export const nextKey = () => ++counter;

export const blankQuestion = (type: ExamQuestionType = 'single'): DraftQuestion => ({
  key: nextKey(),
  type,
  text: '',
  imageUrl: '',
  imageFileId: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  correctIndexes: [],
  partialCredit: false,
  accepted: '',
  language: '',
  explanation: '',
  marks: 1,
});

export const fromQuestion = (q: ExamQuestion): DraftQuestion => ({
  key: nextKey(),
  id: q.id,
  type: q.type,
  text: q.text,
  imageUrl: q.imageUrl ?? '',
  imageFileId: q.imageFileId ?? '',
  options: q.options.length >= 2 ? q.options : ['', '', '', ''],
  correctIndex: q.correctIndex ?? 0,
  correctIndexes: q.correctIndexes ?? [],
  partialCredit: q.partialCredit === true,
  accepted: (q.acceptedAnswers ?? []).join('\n'),
  language: q.language ?? '',
  explanation: q.explanation ?? '',
  marks: q.marks,
});

const isChoice = (type: ExamQuestionType) => type === 'single' || type === 'multiple';

// Returns a message when the question is not ready, otherwise ''.
export function questionProblem(q: DraftQuestion, index: number): string {
  const label = `Question ${index + 1}`;

  if (q.text.trim().length < 3) return `${label}: write the question.`;
  if (!(Number(q.marks) >= 1)) return `${label}: marks must be at least 1.`;

  if (q.imageUrl.trim() && !/^https:\/\//i.test(q.imageUrl.trim())) {
    return `${label}: the image link must start with https://`;
  }

  if (isChoice(q.type)) {
    const options = q.options.map((o) => o.trim());

    if (options.some((o) => !o)) return `${label}: fill every option (or remove the empty one).`;
    if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) return `${label}: two options are the same.`;
    if (q.type === 'multiple' && q.correctIndexes.length === 0) return `${label}: tick the correct options.`;
  }

  return '';
}

// The question as the server expects it.
export function questionBody(q: DraftQuestion): ExamBody['questions'][number] {
  const base = {
    ...(q.id ? { id: q.id } : {}),
    type: q.type,
    text: q.text.trim(),
    marks: Number(q.marks),
    ...(q.imageFileId ? { imageFileId: q.imageFileId } : { imageUrl: q.imageUrl.trim() }),
    explanation: q.explanation.trim(),
  };

  if (q.type === 'single') {
    return { ...base, options: q.options.map((o) => o.trim()), correctIndex: q.correctIndex };
  }

  if (q.type === 'multiple') {
    return {
      ...base,
      options: q.options.map((o) => o.trim()),
      correctIndexes: [...q.correctIndexes].sort((a, b) => a - b),
      partialCredit: q.partialCredit,
    };
  }

  if (q.type === 'truefalse') return { ...base, correctIndex: q.correctIndex };

  if (q.type === 'short') {
    return {
      ...base,
      acceptedAnswers: q.accepted.split('\n').map((x) => x.trim()).filter(Boolean),
    };
  }

  if (q.type === 'code') return { ...base, language: q.language.trim() };

  return base;
}

export default function ExamQuestionEditor({
  q,
  index,
  count,
  locked,
  batchId,
  onChange,
  onMove,
  onRemove,
}: {
  q: DraftQuestion;
  index: number;
  count: number;
  locked: boolean;
  batchId: string;
  onChange: (change: Partial<DraftQuestion>) => void;
  onMove: (step: number) => void;
  onRemove: () => void;
}) {
  const setOption = (i: number, value: string) =>
    onChange({ options: q.options.map((o, x) => (x === i ? value : o)) });

  const removeOption = (i: number) => {
    if (q.options.length <= 2) return;

    const options = q.options.filter((_, x) => x !== i);

    // Option numbers after the removed one move up by one.
    const shift = (n: number) => (n > i ? n - 1 : n);

    onChange({
      options,
      correctIndex: q.correctIndex === i ? 0 : shift(q.correctIndex),
      correctIndexes: q.correctIndexes.filter((n) => n !== i).map(shift),
    });
  };

  const toggleCorrect = (i: number) =>
    onChange({
      correctIndexes: q.correctIndexes.includes(i)
        ? q.correctIndexes.filter((n) => n !== i)
        : [...q.correctIndexes, i],
    });

  function changeType(type: ExamQuestionType) {
    onChange({
      type,
      correctIndex: 0,
      correctIndexes: [],
      ...(isChoice(type) && q.options.filter(Boolean).length < 2 ? { options: ['', '', '', ''] } : {}),
    });
  }

  return (
    <li className="rounded-2xl border border-slate-200 bg-[#F5F8FB] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#B07468]">Question {index + 1}</p>
          <select
            value={q.type}
            disabled={locked}
            onChange={(e) => changeType(e.target.value as ExamQuestionType)}
            aria-label={`Question ${index + 1} type`}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-[#3A5A78] outline-hidden"
          >
            {(Object.keys(QUESTION_TYPE_LABEL) as ExamQuestionType[]).map((type) => (
              <option key={type} value={type}>{QUESTION_TYPE_LABEL[type]}</option>
            ))}
          </select>
        </div>

        {!locked && (
          <div className="flex gap-1">
            <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up" className="rounded-lg p-2 text-slate-500 hover:bg-white disabled:opacity-30"><FiArrowUp /></button>
            <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Move down" className="rounded-lg p-2 text-slate-500 hover:bg-white disabled:opacity-30"><FiArrowDown /></button>
            <button type="button" onClick={onRemove} aria-label="Remove question" className="rounded-lg p-2 text-red-500 hover:bg-white"><FiTrash2 /></button>
          </div>
        )}
      </div>

      <textarea
        rows={2}
        maxLength={1000}
        disabled={locked}
        value={q.text}
        onChange={(e) => onChange({ text: e.target.value })}
        placeholder="Write the question"
        aria-label={`Question ${index + 1} text`}
        className={`${inputClass} mt-2`}
      />

      {q.imageFileId ? (
        <div className="mt-2 space-y-2">
          <ClassFileImage id={q.imageFileId} alt={`Question ${index + 1} picture`} className="max-h-48 rounded-xl border border-slate-200 bg-white" />
          {!locked && (
            <button
              type="button"
              onClick={() => {
                // A picture uploaded a moment ago and not saved yet can be deleted at once.
                void deleteClassFile(q.imageFileId).catch(() => undefined);
                onChange({ imageFileId: '' });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
            >
              <FiTrash2 aria-hidden="true" /> Remove picture
            </button>
          )}
        </div>
      ) : (
        <div className="mt-2 space-y-2">
          <input
            type="url"
            maxLength={500}
            disabled={locked}
            value={q.imageUrl}
            onChange={(e) => onChange({ imageUrl: e.target.value })}
            placeholder="Image link (optional, https://...)"
            aria-label={`Question ${index + 1} image link`}
            className={inputClass}
          />
          {!locked && !q.imageUrl.trim() && (
            <FileUploader
              purpose="exam_question_image"
              context={{ batchId }}
              value={null}
              deleteOnRemove={false}
              hideHint
              label="Or upload a picture"
              onChange={(file) => file && onChange({ imageFileId: file.id, imageUrl: '' })}
            />
          )}
        </div>
      )}

      {q.type === 'single' && (
        <div className="mt-3 space-y-2">
          {q.options.map((option, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" name={`correct-${q.key}`} checked={q.correctIndex === i} disabled={locked} onChange={() => onChange({ correctIndex: i })} aria-label={`Option ${i + 1} is correct`} className="h-4 w-4 shrink-0 accent-emerald-600" />
              <input maxLength={200} disabled={locked} value={option} onChange={(e) => setOption(i, e.target.value)} placeholder={`Option ${i + 1}`} aria-label={`Question ${index + 1} option ${i + 1}`} className={inputClass} />
              {!locked && q.options.length > 2 && (
                <button type="button" onClick={() => removeOption(i)} aria-label="Remove option" className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-red-500"><FiTrash2 /></button>
              )}
            </div>
          ))}
          <p className="text-[11px] text-slate-400">Select the round button of the correct option.</p>
        </div>
      )}

      {q.type === 'multiple' && (
        <div className="mt-3 space-y-2">
          {q.options.map((option, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="checkbox" checked={q.correctIndexes.includes(i)} disabled={locked} onChange={() => toggleCorrect(i)} aria-label={`Option ${i + 1} is correct`} className="h-4 w-4 shrink-0 accent-emerald-600" />
              <input maxLength={200} disabled={locked} value={option} onChange={(e) => setOption(i, e.target.value)} placeholder={`Option ${i + 1}`} aria-label={`Question ${index + 1} option ${i + 1}`} className={inputClass} />
              {!locked && q.options.length > 2 && (
                <button type="button" onClick={() => removeOption(i)} aria-label="Remove option" className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-red-500"><FiTrash2 /></button>
              )}
            </div>
          ))}
          <p className="text-[11px] text-slate-400">Tick every correct option. Full marks only when the student picks exactly these.</p>
          <label className="flex items-start gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={q.partialCredit} disabled={locked} onChange={(e) => onChange({ partialCredit: e.target.checked })} className="mt-0.5 h-4 w-4 accent-[#3A5A78]" />
            <span>Give part of the marks for a part-correct answer (a wrong pick cancels one right pick; no negative marking).</span>
          </label>
        </div>
      )}

      {q.type === 'truefalse' && (
        <div className="mt-3 flex flex-wrap gap-3">
          {['True', 'False'].map((label, i) => (
            <label key={label} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm ${q.correctIndex === i ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-800' : 'border-slate-200 bg-white text-slate-600'}`}>
              <input type="radio" name={`tf-${q.key}`} checked={q.correctIndex === i} disabled={locked} onChange={() => onChange({ correctIndex: i })} className="h-4 w-4 accent-emerald-600" />
              {label} is correct
            </label>
          ))}
        </div>
      )}

      {q.type === 'short' && (
        <div className="mt-3">
          <textarea rows={3} disabled={locked} value={q.accepted} onChange={(e) => onChange({ accepted: e.target.value })} placeholder={'Accepted answers, one per line (optional)'} aria-label={`Question ${index + 1} accepted answers`} className={inputClass} />
          <p className="mt-1 text-[11px] text-slate-400">
            Capital letters and extra spaces are ignored. Leave this empty to read and mark the answers by hand.
          </p>
        </div>
      )}

      {q.type === 'long' && (
        <p className="mt-3 rounded-xl bg-white p-3 text-xs leading-5 text-slate-500">
          The student writes a paragraph (up to 5000 characters). A teacher reads and marks it.
        </p>
      )}

      {q.type === 'code' && (
        <div className="mt-3 space-y-2">
          <input maxLength={30} disabled={locked} value={q.language} onChange={(e) => onChange({ language: e.target.value })} placeholder="Language shown to the student (optional, e.g. Python)" aria-label={`Question ${index + 1} language`} className={inputClass} />
          <p className="rounded-xl bg-white p-3 text-xs leading-5 text-slate-500">
            The student writes code in a monospace box (up to 8000 characters). A teacher reads and marks it.
          </p>
        </div>
      )}

      {q.type === 'file' && (
        <p className="mt-3 rounded-xl bg-white p-3 text-xs leading-5 text-slate-500">
          The student uploads a file (PDF, Word, image, zip or code, up to 10 MB) or pastes a link to it. A teacher opens it and marks it.
        </p>
      )}

      <textarea
        rows={2}
        maxLength={1000}
        disabled={locked}
        value={q.explanation}
        onChange={(e) => onChange({ explanation: e.target.value })}
        placeholder="Explanation or model answer shown in the review (optional)"
        aria-label={`Question ${index + 1} explanation`}
        className={`${inputClass} mt-3`}
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        {!locked && isChoice(q.type) && q.options.length < 6 ? (
          <button type="button" onClick={() => onChange({ options: [...q.options, ''] })} className="text-xs font-bold text-[#3A5A78] hover:underline">+ Add option</button>
        ) : <span />}
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          Marks
          <input type="number" min={1} max={100} disabled={locked} value={q.marks} onChange={(e) => onChange({ marks: Number(e.target.value) })} className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-hidden" />
        </label>
      </div>
    </li>
  );
}