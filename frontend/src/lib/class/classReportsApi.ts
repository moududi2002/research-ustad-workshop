// frontend/src/lib/class/classReportsApi.ts
//
// Reports and analytics (read only).

import { classApi } from './classApi';
import type { AvatarInfo } from './classProfileApi';

export interface ReportBatchOption {
  id: string;
  code: string;
  name: string;
  courseTitle: string;
}

export async function listReportBatches() {
  const { data } = await classApi.get<{ rows: ReportBatchOption[] }>('/reports/batches');
  return data.rows;
}

/* ---------------------------------------------------------------- overview */

export interface OverviewBatchRow {
  id: string;
  code: string;
  name: string;
  courseTitle: string;
  status: string;
  students: number;
  classesTaken: number;
  averageAttendance: number | null;
  averageResult: number | null;
  needAttention: number;
  certificatesIssued: number;
}

export interface ReportsOverview {
  generatedAt: string;
  people: {
    students: number;
    studentsDisabled: number;
    teachers: number;
    admins: number;
    activeLastWeek: number;
  };
  courses: { total: number; published: number };
  batches: { total: number; byStatus: Record<string, number> };
  enrollments: { total: number; byStatus: Record<string, number> };
  certificates: { issued: number; revoked: number; deliveryFailed: number };
  enrollmentsByMonth: { month: string; count: number }[];
  batchRows: OverviewBatchRow[];
}

export async function getReportsOverview() {
  const { data } = await classApi.get<ReportsOverview>('/reports/overview');
  return data;
}

/* ------------------------------------------------------------ batch report */

export type AttentionReason = 'low_attendance' | 'low_result';

export interface BatchReportRow {
  userId: string;
  fullName: string;
  studentId: string | null;
  avatar?: AvatarInfo;
  attendance: { attended: number; total: number; percent: number | null };
  resultPercent: number | null;
  examsTaken: number;
  examsTotal: number;
  assignmentsDone: number;
  assignmentsTotal: number;
  certificate: 'issued' | 'revoked' | null;
  reasons: AttentionReason[];
}

export interface Bucket {
  label: string;
  count: number;
}

export interface BatchReport {
  batch: { id: string; code: string; name: string; status: string };
  thresholds: { attendance: number; result: number };
  kpis: {
    students: number;
    classesTotal: number;
    classesTaken: number;
    averageAttendance: number | null;
    averageResult: number | null;
    needAttention: number;
    certificatesIssued: number;
    certificatesRevoked: number;
  };
  attendanceByClass: {
    id: string;
    title: string;
    startsAt: string | null;
    present: number;
    late: number;
    absent: number;
    excused: number;
    percent: number | null;
  }[];
  attendanceBuckets: Bucket[];
  resultBuckets: Bucket[];
  exams: {
    id: string;
    title: string;
    totalMarks: number;
    passMarks: number;
    attempted: number;
    participation: number | null;
    average: number | null;
    highest: number | null;
    lowest: number | null;
    passRate: number | null;
  }[];
  assignments: {
    id: string;
    title: string;
    dueAt: string;
    maxMarks: number;
    submitted: number;
    late: number;
    graded: number;
    submitRate: number | null;
    average: number | null;
  }[];
  top: { userId: string; fullName: string; studentId: string | null; avatar?: AvatarInfo; resultPercent: number | null }[];
  rows: BatchReportRow[];
}

export async function getBatchReport(batchId: string) {
  const { data } = await classApi.get<BatchReport>(`/reports/batches/${batchId}`);
  return data;
}

export const REASON_LABEL: Record<AttentionReason, string> = {
  low_attendance: 'Low attendance',
  low_result: 'Low result',
};