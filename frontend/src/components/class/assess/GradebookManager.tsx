// frontend/src/components/class/assess/GradebookManager.tsx
//
// Marks of every student of a batch (all exams + assignments) with a CSV download.

'use client';

import { useState } from 'react';
import { FiBarChart2, FiDownload } from 'react-icons/fi';

import { getGradebook, type Gradebook } from '@/lib/class/classAssessApi';
import { EmptyBox, ErrorBox, PageHeader, Pill, useBatchData } from './AssessUi';
import StudentPerformanceModal from './StudentPerformanceModal';

import Avatar from '../shared/Avatar';
import { useClassUser } from '../shared/ClassGuard';
import type { AvatarInfo } from '@/lib/class/classProfileApi';

// Spreadsheet programs run text starting with = + - @ as a formula.
const csvCell = (value: string | number | null) => {
  let text = value === null ? '' : String(value);

  if (/^[=+\-@\t\r]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;

  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

function downloadCsv(book: Gradebook) {
  const head = [
    'Student ID',
    'Name',
    ...book.exams.map((e) => `${e.title} (/${e.totalMarks})`),
    ...book.assignments.map((a) => `${a.title} (/${a.maxMarks})`),
    `Total (/${book.maxTotal})`,
    'Percent',
    'Grade',
  ];

  const lines = book.rows.map((row) => [
    row.studentId,
    row.fullName,
    ...row.examScores,
    ...row.assignmentScores,
    row.total,
    row.percent,
    row.grade?.letter ?? '',
  ]);

  // BOM so Excel reads Bangla names correctly.
  const csv = '﻿' + [head, ...lines].map((line) => line.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');

  link.href = url;
  link.download = `gradebook-${book.batch.code}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function GradebookManager() {
  const isTeacher = useClassUser().role === 'teacher';
  const { batches, batchId, setBatchId, data, loading, error, load, noBatches, noBatchText } =
    useBatchData(getGradebook, 'results');
  const [viewing, setViewing] = useState<{ userId: string; name: string; avatar?: AvatarInfo; studentId?: string | null } | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results"
        text={`Marks of every student in this batch. A dash means not attempted / not graded yet.${isTeacher ? ' Of the assignments, only your own are shown and counted here.' : ''}`}
        batches={batches}
        batchId={batchId}
        onBatch={setBatchId}
        loading={loading}
        onRefresh={() => void load()}
        action={
          <button type="button" disabled={!data || data.rows.length === 0} onClick={() => data && downloadCsv(data)} className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50">
            <FiDownload aria-hidden="true" /> CSV
          </button>
        }
      />

      <ErrorBox message={error} />
      {noBatches && <EmptyBox>{noBatchText}</EmptyBox>}

      {data && data.rows.length === 0 && <EmptyBox>No active students in this batch yet.</EmptyBox>}

      {data && data.rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#F5F8FB] text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="sticky left-0 bg-[#F5F8FB] px-4 py-3">Student</th>
                {data.exams.map((exam) => (
                  <th key={exam.id} className="px-3 py-3" title={exam.title}>
                    <span className="block max-w-32 truncate">{exam.title}</span>
                    <span className="font-medium normal-case text-slate-400">Exam /{exam.totalMarks}</span>
                  </th>
                ))}
                {data.assignments.map((assignment) => (
                  <th key={assignment.id} className="px-3 py-3" title={assignment.title}>
                    <span className="block max-w-32 truncate">{assignment.title}</span>
                    <span className="font-medium normal-case text-slate-400">Task /{assignment.maxMarks}</span>
                  </th>
                ))}
                <th className="px-4 py-3">Total /{data.maxTotal}</th>
                <th className="px-4 py-3">%</th>
                <th className="px-4 py-3">Grade</th>
                <th className="relative px-4 py-3"><span className="sr-only">Details</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.rows.map((row) => (
                <tr key={row.userId}>
                  <td className="sticky left-0 bg-white px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        userId={row.userId}
                        name={row.fullName}
                        avatar={row.avatar}
                        size={38}
                      />

                      <div className="min-w-0">
                        <p className="whitespace-nowrap font-semibold text-slate-900">
                          {row.fullName}
                        </p>
                        <p className="text-xs text-slate-400">
                          {row.studentId ?? ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  {[...row.examScores, ...row.assignmentScores].map((score, index) => (
                    <td key={index} className="px-3 py-3 text-slate-700">{score === null ? '—' : score}</td>
                  ))}
                  <td className="px-4 py-3 font-bold text-[#263D55]">{row.total}</td>
                  <td className="px-4 py-3 font-bold text-[#263D55]">{row.percent}%</td>
                  <td className="px-4 py-3" data-testid="grade-cell">
                    {row.grade ? <Pill tone={row.grade.passed ? 'passed' : 'failed'}>{row.grade.letter}</Pill> : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => setViewing({ userId: row.userId, name: row.fullName, avatar: row.avatar, studentId: row.studentId })} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
                      <FiBarChart2 aria-hidden="true" /> Progress
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewing && data && (
        <StudentPerformanceModal batchId={data.batch.id} userId={viewing.userId} name={viewing.name} avatar={viewing.avatar} studentId={viewing.studentId} onClose={() => setViewing(null)} />
      )}
    </div>
  );
}