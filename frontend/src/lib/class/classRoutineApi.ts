// frontend/src/lib/class/classRoutineApi.ts
//
// Routine (class time + live link) and resources.

import { classApi } from './classApi';
import type { SessionStatus } from './classAcademicApi';
import type { FileInfo } from './classFilesApi';

/* ---------------------------------------------------------- routine */

export interface RoutineBatchOption {
  id: string;
  code: string;
  name: string;
  status: string;
  courseTitle: string;
}

export interface RoutineRow {
  id: string;
  title: string;
  moduleTitle: string;
  startsAt: string | null;
  durationMinutes: number | null;
  status: SessionStatus;
  meetingUrl: string | null;
  meetingPasscode: string | null;
  teachers: string[];
  // The same teachers with the link to their profile.
  teacherLinks?: { id: string; fullName: string; profileUrl: string | null }[];
}

export interface BatchRoutine {
  batch: { id: string; code: string; name: string };
  rows: RoutineRow[];
  serverNow: string;
}

export async function listRoutineBatches() {
  const { data } = await classApi.get<{ rows: RoutineBatchOption[] }>('/routine/batches');
  return data.rows;
}

export async function getBatchRoutine(batchId: string) {
  const { data } = await classApi.get<BatchRoutine>(`/routine/batches/${batchId}`);
  return data;
}

export async function saveSchedule(
  id: string,
  body: {
    startsAt?: string | null;
    durationMinutes?: number;
    meetingUrl?: string | null;
    meetingPasscode?: string | null;
    status?: SessionStatus;
  },
) {
  await classApi.patch(`/routine/sessions/${id}`, body);
}

export interface StudentRoutineRow {
  id: string;
  title: string;
  moduleTitle: string;
  courseTitle: string;
  batchId: string;
  batchCode: string;
  startsAt: string;
  durationMinutes: number | null;
  status: SessionStatus;
  teachers: string[];
  teacherLinks?: { id: string; fullName: string; profileUrl: string | null }[];
  hasLink: boolean;
  join: {
    open: boolean;
    opensAt: string | null;
    endsAt: string | null;
    url: string | null;
    passcode: string | null;
  };
}

export async function getStudentRoutine() {
  const { data } = await classApi.get<{
    rows: StudentRoutineRow[];
    serverNow: string;
    joinOpensBeforeMinutes?: number;
  }>('/learn/routine');

  return data;
}

/* -------------------------------------------------------- resources */

export type ResourceType = 'youtube' | 'link' | 'note' | 'file';
export type ResourceStatus = 'draft' | 'published';

export interface ResourceBatchOption {
  id: string;
  code: string;
  name: string;
  courseTitle: string;
}

export interface ManagedResource {
  id: string;
  title: string;
  description: string;
  type: ResourceType;
  videoId: string | null;
  url: string | null;
  body: string | null;
  // type file: the uploaded file
  file: FileInfo | null;
  sessionId: string | null;
  status: ResourceStatus;
  releaseAt: string | null;
  createdAt: string;
}

export interface ManageResourcesData {
  batch: { id: string; code: string; name: string };
  sessions: { id: string; title: string }[];
  rows: ManagedResource[];
}

export async function listResourceBatches() {
  const { data } = await classApi.get<{ rows: ResourceBatchOption[] }>('/resources/batches');
  return data.rows;
}

export async function getManagedResources(batchId: string) {
  const { data } = await classApi.get<ManageResourcesData>(`/resources/batches/${batchId}`);
  return data;
}

export interface ResourceInput {
  title?: string;
  description?: string;
  type?: ResourceType;
  url?: string;
  body?: string;
  // type file: id of the uploaded file
  fileId?: string;
  sessionId?: string | null;
  status?: ResourceStatus;
  releaseAt?: string | null;
}

export async function saveResource(
  batchId: string,
  id: string | null,
  body: ResourceInput,
) {
  if (id) {
    // The type cannot be changed after creation.
    const { type: _type, ...rest } = body;
    await classApi.patch(`/resources/${id}`, rest);
  } else {
    await classApi.post(`/resources/batches/${batchId}`, body);
  }
}

export async function deleteResource(id: string) {
  await classApi.delete(`/resources/${id}`);
}

export interface StudentResource {
  id: string;
  title: string;
  description: string;
  type: ResourceType;
  sessionId: string | null;
  url: string | null;
  hasBody: boolean;
  file: FileInfo | null;
}

export async function getStudentResources(batchId: string) {
  const { data } = await classApi.get<{ rows: StudentResource[] }>(`/resources/my/${batchId}`);
  return data.rows;
}

export interface WatchData {
  resource: {
    id: string;
    title: string;
    description: string;
    type: ResourceType;
    videoId: string | null;
    url: string | null;
    body: string | null;
    file: FileInfo | null;
    batchId: string;
  };
  viewer: { name: string; studentId: string };
}

export async function getWatch(id: string) {
  const { data } = await classApi.get<WatchData>(`/resources/my/watch/${id}`);
  return data;
}