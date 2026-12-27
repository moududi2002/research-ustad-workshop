// frontend/src/components/class/assess/SectionAnswerView.tsx
//
// Shows the answer of one section (text, link, files, table) for reading.

import { FiExternalLink } from 'react-icons/fi';

import type { AssignmentSection, SectionAnswer } from '@/lib/class/classAssessApi';
import { formatBytes, type FileInfo } from '@/lib/class/classFilesApi';
import FileDownloadButton from '../shared/FileDownloadButton';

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
  const rows = (answer?.rows ?? []).map((cells, index) => ({ cells, index })).filter((r) => r.cells.some((c) => c.trim()));

  if (!answer?.text.trim() && !answer?.link && !files.length && !rows.length) {
    return <p className="text-sm italic text-slate-400">No answer.</p>;
  }

  return (
    <div className="space-y-3">
      {answer?.text.trim() && <AnswerText text={answer.text} />}

      {section.table && rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-max border-collapse text-left text-sm">
            <thead className="bg-[#263D55] text-xs text-white">
              <tr>
                <th className="px-3 py-2.5 font-bold">{section.table.rowLabel}</th>
                {section.table.columns.map((column, i) => (
                  <th key={i} className="px-3 py-2.5 font-bold">{column}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.map(({ cells, index }) => (
                <tr key={index} className="align-top">
                  <th scope="row" className="px-3 py-2.5 font-bold text-[#3A5A78]">{index + 1}</th>
                  {cells.map((cell, i) => (
                    <td key={i} className="max-w-72 min-w-36 whitespace-pre-line wrap-break-word px-3 py-2.5 leading-6 text-slate-700">
                      {cell.trim() || <span className="text-slate-300">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {answer?.link && <AnswerLink href={answer.link} />}
      {files.map((slot) => <AnswerFile key={slot.id} label={slot.label} file={answer!.files[slot.id]!} />)}
    </div>
  );
}
