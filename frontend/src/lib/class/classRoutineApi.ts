
// frontend/src/lib/class/classRoutineApi.ts
//
// Routine (class time + live link) and resources.

import { classApi } from './classApi';
import type { SessionStatus } from './classAcademicApi';
import type { FileInfo } from './classFilesApi';
import type { AvatarInfo } from './classProfileApi';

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

  // The same teachers with the link to their profile and avatar.
  teacherLinks?: {
    id: string;
    fullName: string;
    profileUrl: string | null;
    avatar: AvatarInfo;
  }[];
}

export interface BatchRoutine {
  batch: { id: string; code: string; name: string };
  rows: RoutineRow[];
  serverNow: string;
}

export async function listRoutineBatches() {
  const { data } = await classApi.get<{ rows: RoutineBatchOption[] }>(
    '/routine/batches',
  );

  return data.rows;
}

export async function getBatchRoutine(batchId: string) {
  const { data } = await classApi.get<BatchRoutine>(
    `/routine/batches/${batchId}`,
  );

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

  teacherLinks?: {
    id: string;
    fullName: string;
    profileUrl: string | null;
    avatar: AvatarInfo;
  }[];

  hasLink: boolean;

  join: {
    open: boolean;
    opensAt: string | null;
    endsAt: string | null;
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

/** The live-class link of one class; asked for only when Join is pressed. */
export async function getClassJoinUrl(sessionId: string) {
  const { data } = await classApi.post<{ url: string }>(
    `/learn/join/${encodeURIComponent(sessionId)}`,
  );

  return data.url;
}

/* -------------------------------------------------------- resources */

export type ResourceType = 'youtube' | 'link' | 'note' | 'file' | 'mux';
export type ResourceStatus = 'draft' | 'published';

export interface ResourceBatchOption {
  id: string;
  code: string;
  name: string;
  courseTitle: string;
}

// A private video stored at Mux.
export interface MuxInfo {
  status: 'uploading' | 'processing' | 'ready' | 'errored';
  duration: number | null;
  error: string | null;
}

export interface MuxPlayback {
  playbackId: string;
  token: string;
  expiresAt: number;
  duration: number | null;
}

export interface MuxSetup {
  canUpload: boolean;
  api: boolean;
  signing: boolean;
  domainLock: boolean;
  quality: string;
}

export type ResourceAudience = 'all' | 'students' | 'teachers';

export interface ResourceComment {
  id: string;
  // Older servers do not send these two.
  userId?: string;
  avatar?: AvatarInfo;
  name: string;
  role: string;
  text: string;
  at: string;
  mine: boolean;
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
  mux: MuxInfo | null;
  sessionId: string | null;

  // A note (.md / .pdf) for the teachers of this class. Students never get it.
  instruction: FileInfo | null;

  // A teacher can change only the resources of his own classes.
  canEdit: boolean;

  // A teacher may write to the Admin about an Admin's published resource.
  canComment: boolean;

  // 'me': made by the person looking; otherwise who made it.
  origin: 'me' | 'admin' | 'teacher';

  // Only an Admin / Super Admin gets the name of the teacher who made it.
  creator: { name: string; role: string } | null;

  // Published only: who can see it.
  audience: ResourceAudience;

  // The class presentation (Presentation Kit) set by the Admin for the class teachers.
  isPresentation: boolean;

  comments: ResourceComment[];
  status: ResourceStatus;
  releaseAt: string | null;
  createdAt: string;
}

export interface ManageResourcesData {
  batch: { id: string; code: string; name: string };
  sessions: { id: string; title: string }[];

  // 'own': a teacher sees the course resources and those of his own classes.
  scope: 'all' | 'own';

  rows: ManagedResource[];
}

export async function listResourceBatches() {
  const { data } = await classApi.get<{ rows: ResourceBatchOption[] }>(
    '/resources/batches',
  );

  return data.rows;
}

export async function getManagedResources(batchId: string) {
  const { data } = await classApi.get<ManageResourcesData>(
    `/resources/batches/${batchId}`,
  );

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

  // Admin only. null removes the instruction.
  instructionFileId?: string | null;

  // Only sent for a published resource.
  audience?: ResourceAudience;

  // Admin only.
  isPresentation?: boolean;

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

export async function addResourceComment(id: string, text: string) {
  const { data } = await classApi.post<{ comments: ResourceComment[] }>(
    `/resources/${id}/comments`,
    { text },
  );

  return data.comments;
}

export async function removeResourceComment(id: string, commentId: string) {
  const { data } = await classApi.delete<{ comments: ResourceComment[] }>(
    `/resources/${id}/comments/${commentId}`,
  );

  return data.comments;
}

export async function deleteResource(id: string) {
  await classApi.delete(`/resources/${id}`);
}

export interface StudentResource {
  id: string;
  // Its name in the link, for example class-02.
  slug?: string | null;
  title: string;
  description: string;
  type: ResourceType;
  sessionId: string | null;
  url: string | null;
  hasBody: boolean;
  duration?: number | null;
  file: FileInfo | null;
}

export async function getStudentResources(batchId: string) {
  const { data } = await classApi.get<{ rows: StudentResource[] }>(
    `/resources/my/${batchId}`,
  );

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
    slug?: string | null;
    batchSlug?: string | null;
  };

  mux: MuxPlayback | null;
  viewer: { name: string; studentId: string };
}

export async function getWatch(id: string) {
  const { data } = await classApi.get<WatchData>(
    `/resources/my/watch/${id}`,
  );

  return data;
}

/* ------------------------------------------------ Mux videos (Admin) */

export async function getMuxSetup() {
  const { data } = await classApi.get<MuxSetup>('/resources/mux/status');

  return data;
}

export interface VideoInput {
  title: string;
  description?: string;
  sessionId?: string | null;
  status?: ResourceStatus;
  releaseAt?: string | null;
}

// Creates the resource and the one time upload address at Mux.
export async function startVideoUpload(
  batchId: string,
  body: VideoInput,
) {
  const { data } = await classApi.post<{
    resource: ManagedResource;
    upload: { url: string };
  }>(`/resources/batches/${batchId}/mux`, body);

  return data;
}

export async function syncVideo(id: string) {
  const { data } = await classApi.post<{ resource: ManagedResource }>(
    `/resources/${id}/mux-sync`,
  );

  return data.resource;
}

export async function getVideoPreview(id: string) {
  const { data } = await classApi.get<{
    mux: MuxPlayback;
    viewer: { name: string; studentId: string };
  }>(`/resources/${id}/mux-preview`);

  return data;
}

export async function createDomainLock() {
  const { data } = await classApi.post<{
    id: string;
    domains: string[];
  }>('/resources/mux/domain-lock');

  return data;
}
