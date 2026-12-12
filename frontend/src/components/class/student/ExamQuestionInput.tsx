// frontend/src/components/class/student/ExamQuestionInput.tsx
//
// One question of the exam paper, with the right input for its type.

'use client';

import type { ExamAnswer, ExamPaperQuestion } from '@/lib/class/classAssessApi';
import type { FileInfo } from '@/lib/class/classFilesApi';
import FileUploader from '../shared/FileUploader';

const LIMITS = { short: 500, long: 5000, code: 8000, file: 500 } as const;

const textBox =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-hidden transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10';

const isLink = (value: string) => /^https?:\/\//i.test(value.trim());

const fileIdOf = (value: string) => /^file:([a-f0-9]{24})$/.exec(value)?.[1] ?? null;

export default function ExamQuestionInput({
  question,
  index,
  value,
  examId,
  files,
  onFile,
  onChange,
}: {
  question: ExamPaperQuestion;
  index: number;
  value: ExamAnswer | undefined;
  examId: string;
  // Name and size of uploaded answers, by file id.
  files: Record<string, FileInfo>;
  onFile: (file: FileInfo) => void;
  // null = the answer was cleared.
  onChange: (value: ExamAnswer | null) => void;
}) {
  const { type } = question;
  const label = `Question ${index + 1}`;

  if (type === 'single' || type === 'multiple' || type === 'truefalse') {
    const multiple = type === 'multiple';
    const picked = multiple ? (Array.isArray(value) ? value : []) : [];

    return (
      <div className="mt-3 space-y-2">
        {multiple && <p className="text-xs font-semibold text-slate-500">Select all that apply.</p>}

        {question.options.map((option, position) => {
          // Answers use the original option number, also when shuffled.
          const number = question.optionIndexes?.[position] ?? position;
          const chosen = multiple ? picked.includes(number) : value === number;

          return (
            <label key={number} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${chosen ? 'border-[#3A5A78] bg-[#3A5A78]/5 font-semibold text-[#263D55]' : 'border-slate-200 text-slate-700 hover:border-[#3A5A78]/40'}`}>
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={question.id}
                checked={chosen}
                onChange={() => {
                  if (multiple) {
                    const next = chosen ? picked.filter((n) => n !== number) : [...picked, number];

                    onChange(next.length ? next.sort((a, b) => a - b) : null);
                  } else {
                    onChange(number);
                  }
                }}
                className="h-4 w-4 accent-[#3A5A78]"
              />
              {option}
            </label>
          );
        })}

        {!multiple && value !== undefined && (
          <button type="button" onClick={() => onChange(null)} className="text-xs font-bold text-slate-400 hover:text-[#3A5A78]">
            Clear my answer
          </button>
        )}
      </div>
    );
  }

  const text = typeof value === 'string' ? value : '';

  if (type === 'short') {
    return (
      <div className="mt-3">
        <input
          value={text}
          maxLength={LIMITS.short}
          onChange={(e) => onChange(e.target.value || null)}
          placeholder="Type your answer"
          aria-label={`${label} answer`}
          className={textBox}
        />
      </div>
    );
  }

  if (type === 'file') {
    const fileId = fileIdOf(text);
    const info: FileInfo | null = fileId
      ? files[fileId] ?? { id: fileId, name: 'Uploaded file', size: 0, mime: '', kind: 'archive' }
      : null;

    return (
      <div className="mt-3 space-y-3">
        <FileUploader
          purpose="exam_answer"
          context={{ examId }}
          value={info}
          deleteOnRemove={false}
          label="Upload your file"
          onChange={(file) => {
            if (file) onFile(file);
            onChange(file ? `file:${file.id}` : null);
          }}
        />

        {!fileId && (
          <div>
        <input
          type="url"
          value={text}
          maxLength={LIMITS.file}
          onChange={(e) => onChange(e.target.value || null)}
          placeholder="Paste the link to your file (https://...)"
          aria-label={`${label} file link`}
          className={textBox}
        />
        <p className="mt-1 text-xs text-slate-400">
          Or paste a link (Google Drive, GitHub...) and allow your teacher to view it.
        </p>
        {text && !isLink(text) && <p className="mt-1 text-xs text-amber-700">The link should start with https://</p>}
          </div>
        )}
      </div>
    );
  }

  const limit = type === 'code' ? LIMITS.code : LIMITS.long;

  return (
    <div className="mt-3">
      {type === 'code' && question.language && (
        <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">{question.language}</p>
      )}
      <textarea
        value={text}
        rows={type === 'code' ? 12 : 7}
        maxLength={limit}
        spellCheck={type !== 'code'}
        onChange={(e) => onChange(e.target.value || null)}
        placeholder={type === 'code' ? 'Write your code here' : 'Write your answer here'}
        aria-label={`${label} answer`}
        className={`${textBox} ${type === 'code' ? 'font-mono text-[13px] leading-5' : 'leading-6'}`}
        style={type === 'code' ? { tabSize: 2, whiteSpace: 'pre' } : undefined}
        onKeyDown={(e) => {
          // Tab inserts spaces in a code box instead of leaving it.
          if (type !== 'code' || e.key !== 'Tab') return;

          e.preventDefault();

          const area = e.currentTarget;
          const next = `${area.value.slice(0, area.selectionStart)}  ${area.value.slice(area.selectionEnd)}`;
          const caret = area.selectionStart + 2;

          onChange(next.slice(0, limit) || null);
          requestAnimationFrame(() => area.setSelectionRange(caret, caret));
        }}
      />
      <p className="mt-1 text-right text-xs text-slate-400">{text.length} / {limit}</p>
    </div>
  );
}