// frontend/src/lib/class/classCommunityApi.ts
//
// Forum, notification bell and notice email / SMS.

import { classApi } from './classApi';
import type { AvatarInfo } from './classProfileApi';

/* ------------------------------------------------------------ forum */

export interface ForumBatch {
  id: string;
  // Its name in the link.
  slug?: string;
  code: string;
  name: string;
  courseTitle: string;
}

export type ForumRole = 'student' | 'teacher' | 'admin';

export interface ForumThread {
  id: string;
  batchId: string;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  avatar: AvatarInfo;
  authorRole: ForumRole;
  mine: boolean;
  pinned: boolean;
  locked: boolean;
  resolved: boolean;
  replies: number;
  lastPostAt: string;
  lastPostByName: string;
  createdAt: string;
  edited: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canResolve: boolean;
  canModerate: boolean;
  canReply: boolean;
}

export interface ForumPost {
  id: string;
  body: string;
  authorId: string;
  authorName: string;
  avatar: AvatarInfo;
  authorRole: ForumRole;
  mine: boolean;
  createdAt: string;
  edited: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface ForumList {
  batch: { id: string; code: string };
  moderator: boolean;
  page: number;
  pageSize: number;
  total: number;
  rows: ForumThread[];
}

export type ForumFilter = 'all' | 'open' | 'resolved' | 'mine';

export async function getForumBatches() {
  const { data } = await classApi.get<{ rows: ForumBatch[] }>('/forum/batches');
  return data.rows;
}

export async function getForumThreads(
  batchId: string,
  params: { search: string; filter: ForumFilter; page: number },
) {
  const { data } = await classApi.get<ForumList>(`/forum/batches/${batchId}/threads`, {
    params: {
      search: params.search || undefined,
      filter: params.filter === 'all' ? undefined : params.filter,
      page: params.page,
    },
  });
  return data;
}

export async function getForumThread(id: string) {
  const { data } = await classApi.get<{
    batch: { id: string; code: string };
    thread: ForumThread;
    posts: ForumPost[];
  }>(`/forum/threads/${id}`);
  return data;
}

export async function createForumThread(batchId: string, body: { title: string; body: string }) {
  const { data } = await classApi.post<{ thread: ForumThread }>(
    `/forum/batches/${batchId}/threads`,
    body,
  );
  return data.thread;
}

export async function editForumThread(id: string, body: { title?: string; body?: string }) {
  await classApi.patch(`/forum/threads/${id}`, body);
}

export async function setForumThreadState(
  id: string,
  body: { pinned?: boolean; locked?: boolean; resolved?: boolean },
) {
  await classApi.patch(`/forum/threads/${id}/state`, body);
}

export async function deleteForumThread(id: string) {
  await classApi.delete(`/forum/threads/${id}`);
}

export async function replyForumThread(id: string, body: string) {
  await classApi.post(`/forum/threads/${id}/posts`, { body });
}

export async function editForumPost(id: string, body: string) {
  await classApi.patch(`/forum/posts/${id}`, { body });
}

export async function deleteForumPost(id: string) {
  await classApi.delete(`/forum/posts/${id}`);
}

/* ----------------------------------------------------- notifications */

export type NotificationType =
  | 'notice'
  | 'resource'
  | 'exam'
  | 'assignment'
  | 'graded'
  | 'certificate'
  | 'forum_reply'
  | 'forum_thread'
  | 'submission'
  | 'profile_request';

export interface NotificationItem {
  key: string;
  type: NotificationType;
  title: string;
  text: string;
  at: string;
  href: string;
  unread: boolean;
}

export async function getNotifications() {
  const { data } = await classApi.get<{ unread: number; rows: NotificationItem[] }>('/notifications');
  return data;
}

export async function markNotificationsSeen(upTo?: string) {
  await classApi.post('/notifications/seen', upTo ? { upTo } : {});
}

/* --------------------------------------------- notice email / sms */

export interface DeliveryCounts {
  queued: number;
  sending: number;
  sent: number;
  failed: number;
}

export interface NoticeDelivery {
  notice: { id: string; title: string };
  sendable: boolean;
  canSms: boolean;
  recipients: { students: number; withEmail: number; withPhone: number };
  email: DeliveryCounts;
  sms: DeliveryCounts;
  failed: {
    id: string;
    name: string;
    channel: 'email' | 'sms';
    error: string;
    attempts: number;
    canRetry: boolean;
  }[];
}

export interface SendNoticeResult {
  queued: { email: number; sms: number };
  alreadySent: { email: number; sms: number };
  noContact: { email: number; sms: number };
}

export async function getNoticeDelivery(id: string) {
  const { data } = await classApi.get<NoticeDelivery>(`/engage/notices/${id}/delivery`);
  return data;
}

export async function sendNotice(id: string, body: { email: boolean; sms: boolean }) {
  const { data } = await classApi.post<SendNoticeResult>(`/engage/notices/${id}/send`, body);
  return data;
}

export async function retryNotice(id: string) {
  const { data } = await classApi.post<{ requeued: number }>(`/engage/notices/${id}/retry`);
  return data;
}