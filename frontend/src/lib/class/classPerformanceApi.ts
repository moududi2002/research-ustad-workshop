// frontend/src/lib/class/classPerformanceApi.ts
//
// Performance history and the result PDF.

import { classApi } from './classApi';
import type { LetterGrade, MyResults } from './classAssessApi';

export interface TimelineItem {
  kind: 'exam' | 'assignment';
  id: string;
  title: string;
  at: string;
  earned: number;
  total: number;
  percent: number;
  // null when fewer than 3 students are in the class.
  classAverage: number | null;
}

export interface BatchPerformance {
  student: { userId: string; fullName: string; studentId: string | null };
  batch: { id: string; code: string; name: string; status: string; courseTitle: string };
  summary: MyResults['summary'] & { grade: LetterGrade | null };
  exams: MyResults['exams'];
  assignments: MyResults['assignments'];
  attendance: { attended: number; total: number; percent: number | null };
  // Work waiting to be marked / never handed in.
  waitingCount: number;
  missingCount: number;
  timeline: TimelineItem[];
}

export async function getMyPerformance() {
  const { data } = await classApi.get<{ batches: BatchPerformance[] }>('/learn/performance');
  return data.batches;
}

export async function getStudentPerformance(batchId: string, userId: string) {
  const { data } = await classApi.get<BatchPerformance>(
    `/assess/batches/${batchId}/students/${userId}/performance`,
  );
  return data;
}

// Saves the result sheet. `staffUserId` is set when a teacher / admin
// downloads the sheet of one of their students.
export async function downloadResultPdf(batchId: string, name: string, staffUserId?: string) {
  const path = staffUserId
    ? `/assess/batches/${batchId}/students/${staffUserId}/result.pdf`
    : `/learn/batches/${batchId}/result.pdf`;

  const { data } = await classApi.get<Blob>(path, { responseType: 'blob' });
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');

  link.href = url;
  link.download = name;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export const awayText = (seconds: number) => {
  if (seconds < 60) return `${seconds}s`;

  const m = Math.floor(seconds / 60);

  return m < 60 ? `${m}m ${seconds % 60}s` : `${Math.floor(m / 60)}h ${m % 60}m`;
};