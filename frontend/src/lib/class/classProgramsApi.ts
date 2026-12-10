// frontend/src/lib/class/classProgramsApi.ts
//
// Programs (the courses / workshops people register for), the Student ID
// and "my registered courses".

import { classApi } from './classApi';
import type { BatchInput, BatchRow, BatchStatus, EnrollmentStatus } from './classAcademicApi';

export interface ProgramBatch {
  id: string;
  courseId: string;
  courseTitle: string;
  name: string;
  code: string;
  status: BatchStatus;
  enrolled: number;
}

export interface ProgramRow {
  key: string;
  title: string;
  shortTitle: string;
  kind: 'workshop' | 'course';
  registered: number;
  withAccount: number;
  waiting: number;
  batches: ProgramBatch[];
}

export interface ProgramsOverview {
  programs: ProgramRow[];
  students: { total: number };
}

export interface ProgramSync {
  registered: number;
  withAccount: number;
  waiting: number;
  added: number;
  skipped: number;
  full: number;
}

export interface IdSyncResult {
  total: number;
  created: number;
  updated: number;
  migrated: number;
}

export interface MyProgram {
  key: string;
  title: string;
  shortTitle: string;
  kind: 'workshop' | 'course';
  registrationId: string;
  registeredAt: string;
  batches: {
    id: string;
    name: string;
    code: string;
    status: BatchStatus;
    enrollment: EnrollmentStatus | null;
  }[];
}

export interface MyPrograms {
  studentId: string | null;
  olderIds: string[];
  programs: MyProgram[];
}

export async function getPrograms() {
  const { data } = await classApi.get<ProgramsOverview>('/programs');

  return data;
}

export async function syncStudentIds() {
  const { data } = await classApi.post<{ result: IdSyncResult }>('/programs/sync-ids');

  return data.result;
}

export async function createProgramBatch(body: BatchInput & { programKey: string }) {
  const { data } = await classApi.post<{
    batch: Pick<BatchRow, 'id' | 'name' | 'code'> & { programKey: string };
    sync: ProgramSync | null;
  }>('/programs/batches', body);

  return data;
}

export async function linkBatchProgram(batchId: string, programKey: string | null) {
  const { data } = await classApi.put<{ sync: ProgramSync | null }>(
    `/programs/batches/${batchId}`,
    { programKey },
  );

  return data.sync;
}

export async function syncProgramBatch(batchId: string) {
  const { data } = await classApi.post<{ result: ProgramSync }>(
    `/programs/batches/${batchId}/sync`,
  );

  return data.result;
}

export async function getMyPrograms() {
  const { data } = await classApi.get<MyPrograms>('/learn/programs');

  return data;
}

// The registration (and its ID) behind a batch: the program the batch is
// linked to, as registered under the student's email.
export function registrationForBatch(my: MyPrograms | null, batchId: string) {
  if (!my) return null;

  const program = my.programs.find((p) => p.batches.some((b) => b.id === batchId));

  return program
    ? { registrationId: program.registrationId, title: program.title, shortTitle: program.shortTitle }
    : null;
}

export const syncSummary = (sync: ProgramSync | null | undefined) => {
  if (!sync) return '';

  const parts = [`${sync.added} student${sync.added === 1 ? '' : 's'} added`];

  if (sync.waiting > 0) parts.push(`${sync.waiting} still need to create an account`);
  if (sync.full > 0) parts.push(`${sync.full} could not join (batch full)`);

  return parts.join(' · ');
};