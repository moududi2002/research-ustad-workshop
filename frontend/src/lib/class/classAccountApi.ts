// frontend/src/lib/class/classAccountApi.ts
//
// Devices the person is logged in on, and private messages.

import { classApi, type ClassRole } from './classApi';
import type { AvatarInfo } from './classProfileApi';

/* ------------------------------------------------------------- devices */

export interface Device {
  id: string;
  browser: string;
  os: string;
  kind: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  ip: string;
  createdAt: string;
  lastSeenAt: string;
  // The browser that is asking.
  current: boolean;
}

export async function listDevices() {
  const { data } = await classApi.get<{ tracked: boolean; rows: Device[] }>('/auth/sessions');
  return data;
}

export async function revokeDevice(id: string) {
  await classApi.delete(`/auth/sessions/${id}`);
}

export async function revokeOtherDevices() {
  const { data } = await classApi.post<{ success: boolean; ended: number }>('/auth/sessions/revoke-others', {});
  return data.ended;
}

/* ------------------------------------------------------------ messages */

export interface ChatPerson {
  userId: string;
  fullName: string;
  role: ClassRole;
  studentId: string | null;
  // What the person chose; the real name is always shown too.
  nickname: string | null;
  avatar: AvatarInfo;
}

export interface ChatThreadRow {
  id: string;
  other: ChatPerson & { active: boolean };
  lastPreview: string;
  lastMessageAt: string;
  lastFromMe: boolean;
  unread: boolean;
}

export interface ChatMessage {
  id: string;
  // 1, 2, 3 ... inside the conversation.
  seq: number;
  mine: boolean;
  body: string;
  deleted: boolean;
  createdAt: string;
}

export interface ChatPage {
  thread: { id: string; other: ChatPerson & { active: boolean }; canReply: boolean };
  hasMore: boolean;
  // Oldest first.
  rows: ChatMessage[];
}

export async function getChatContacts(q = '') {
  const { data } = await classApi.get<{ rows: ChatPerson[]; needsSearch: boolean }>('/chat/contacts', {
    params: q ? { q } : {},
  });
  return data;
}

export async function getChatThreads() {
  const { data } = await classApi.get<{ rows: ChatThreadRow[] }>('/chat/threads');
  return data.rows;
}

export async function getChatUnread() {
  const { data } = await classApi.get<{ unread: number }>('/chat/unread');
  return data.unread;
}

export async function startChat(userId: string, body: string) {
  const { data } = await classApi.post<{ threadId: string; message: ChatMessage }>('/chat/threads', { userId, body });
  return data;
}

export async function getChatMessages(threadId: string, before?: number) {
  const { data } = await classApi.get<ChatPage>(`/chat/threads/${threadId}/messages`, {
    params: before ? { before } : {},
  });
  return data;
}

export async function sendChatMessage(threadId: string, body: string) {
  const { data } = await classApi.post<{ message: ChatMessage }>(`/chat/threads/${threadId}/messages`, { body });
  return data.message;
}

export async function markChatRead(threadId: string) {
  await classApi.post(`/chat/threads/${threadId}/read`, {});
}

export async function deleteChatMessage(messageId: string) {
  await classApi.delete(`/chat/messages/${messageId}`);
}

// The header badge listens for this to refresh at once.
export const CHAT_CHANGED = 'class:chat-changed';