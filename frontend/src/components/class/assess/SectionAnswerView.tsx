// frontend/src/components/class/assess/SectionAnswerView.tsx
//
// Shows the answer of one section (text, link, files, table) for reading.

import { FiExternalLink } from 'react-icons/fi';

import type { AssignmentSection, SectionAnswer } from '@/lib/class/classAssessApi';
import { formatBytes, type FileInfo } from '@/lib/class/classFilesApi';
import FileDownloadButton from '../shared/FileDownloadButton';
import MatrixTable, { hasAnswer } from '../shared/MatrixTable';

export function AnswerFile({ label, file }: { label?: string; file: FileInfo }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <span className="min-w-0 flex-1 basis-40">
        {label && <span className="block text-xs font-bold text-[#3A5A78]">{label}</span>}
        <span className="block truncate text-sm font-semibold text-slate-800">{file.name}</span>
        <span className="block text-xs text-slate-500">{formatBytes(file.size)}</span>
      </span>
      <FileDownloadButton file={file} />
    </div>
  );
}

export function AnswerLink({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-2 break-all text-sm font-semibold text-[#3A5A78] hover:underline">
      <FiExternalLink aria-hidden="true" className="shrink-0" /> {href}
    </a>
  );
}

export const AnswerText = ({ text }: { text: string }) => (
  <p className="whitespace-pre-line wrap-break-word rounded-xl bg-[#F5F8FB] p-4 text-sm leading-7 text-slate-800">{text}</p>
);

export default function SectionAnswerView({
  section,
  answer,
}: {
  section: AssignmentSection;
  answer?: SectionAnswer;
}) {
  const files = section.files.filter((slot) => answer?.files[slot.id]);
  const filled = answer?.rows.some(hasAnswer) ?? false;

  if (!answer?.text.trim() && !answer?.link && !files.length && !filled) {
    return <p className="text-sm italic text-slate-400">No answer.</p>;
  }

  return (
    <div className="space-y-3">
      {answer?.text.trim() && <AnswerText text={answer.text} />}

      {section.table && filled && <MatrixTable table={section.table} rows={answer!.rows} />}

      {answer?.link && <AnswerLink href={answer.link} />}
      {files.map((slot) => <AnswerFile key={slot.id} label={slot.label} file={answer!.files[slot.id]!} />)}
    </div>
  );
}
