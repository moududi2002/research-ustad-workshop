// frontend/src/lib/class/classEngageApi.ts
//
// Attendance and notices.

import { classApi } from './classApi';

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

export const ATTENDANCE_LABEL: Record<AttendanceStatus, string> = {
  present: 'Present',
  late: 'Late',
  absent: 'Absent',
  excused: 'Excused',
};

/* ------------------------------------------------------- attendance */

export interface AttendanceSessionRow {
  id: string;
  title: string;
  moduleTitle: string;
  startsAt: string | null;
  status: 'scheduled' | 'completed' | 'cancelled';
  taken: boolean;
  present: number;
  late: number;
  absent: number;
  excused: number;
}

import type { AvatarInfo } from './classProfileApi';

export interface AttendanceSessions {
  batch: { id: string; code: string; name: string };
  studentCount: number;
  rows: AttendanceSessionRow[];
}

export async function getAttendanceSessions(batchId: string) {
  const { data } = await classApi.get<AttendanceSessions>(
    `/engage/batches/${batchId}/attendance/sessions`,
  );
  return data;
}

export interface AttendanceSheet {
  session: {
    id: string;
    title: string;
    startsAt: string | null;
    status: string;
  };
  rows: {
    userId: string;
    fullName: string;
    studentId: string | null;
    avatar: AvatarInfo;
    status: AttendanceStatus | null;
  }[];
}

export async function getAttendanceSheet(sessionId: string) {
  const { data } = await classApi.get<AttendanceSheet>(`/engage/sessions/${sessionId}/attendance`);
  return data;
}

export async function saveAttendance(
  sessionId: string,
  records: { userId: string; status: AttendanceStatus }[],
) {
  await classApi.put(`/engage/sessions/${sessionId}/attendance`, { records });
}

export interface AttendanceReport {
  batch: { id: string; code: string; name: string };
  sessions: { id: string; title: string; startsAt: string | null }[];
  rows: {
    userId: string;
    fullName: string;
    studentId: string | null;
    avatar: AvatarInfo;
    statuses: (AttendanceStatus | null)[];
    attended: number;
    total: number;
    percent: number | null;
  }[];
}

export async function getAttendanceReport(batchId: string) {
  const { data } = await classApi.get<AttendanceReport>(
    `/engage/batches/${batchId}/attendance/report`,
  );
  return data;
}

export interface MyAttendance {
  rows: { id: string; title: string; startsAt: string | null; status: AttendanceStatus | null }[];
  summary: {
    present: number;
    late: number;
    absent: number;
    excused: number;
    attended: number;
    total: number;
    percent: number | null;
  };
}

export async function getMyAttendance(batchId: string) {
  const { data } = await classApi.get<MyAttendance>(`/learn/batches/${batchId}/attendance`);
  return data;
}

/* ---------------------------------------------------------- notices */

export interface ManagedNotice {
  id: string;
  scope: 'batch' | 'all';
  title: string;
  body: string;
  pinned: boolean;
  status: 'draft' | 'published';
  publishAt: string | null;
  // Older servers do not send the id and picture.
  createdById?: string | null;
  createdByName: string;
  createdByAvatar?: AvatarInfo;
  createdAt: string;
  canEdit: boolean;
}

export interface ManagedNotices {
  batch: { id: string; code: string; name: string };
  canWriteGlobal: boolean;
  rows: ManagedNotice[];
}

export async function getManagedNotices(batchId: string) {
  const { data } = await classApi.get<ManagedNotices>(`/engage/batches/${batchId}/notices`);
  return data;
}

export interface NoticeBody {
  title: string;
  body: string;
  pinned: boolean;
  status: 'draft' | 'published';
  publishAt: string | null;
}

export async function saveNotice(
  batchId: string,
  id: string | null,
  body: Partial<NoticeBody> & { audience?: 'batch' | 'all' },
) {
  if (id) await classApi.patch(`/engage/notices/${id}`, body);
  else await classApi.post(`/engage/batches/${batchId}/notices`, body);
}

export async function deleteNotice(id: string) {
  await classApi.delete(`/engage/notices/${id}`);
}

export interface StudentNotice {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  batchCode: string | null;
  by: string;
  byId?: string | null;
  byAvatar?: AvatarInfo;
  at: string;
}

export async function getMyNotices() {
  const { data } = await classApi.get<{ rows: StudentNotice[] }>('/learn/notices');
  return data.rows;
}