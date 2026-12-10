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
  // A picture sent with the message (the body is then its caption, may be empty).
  image: { id: string; mime: string; size: number } | null;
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

/* ---------------------------------------------------------- pictures */

export async function sendChatImage(threadId: string, picture: Blob, caption: string) {
  const form = new FormData();

  form.append('file', picture, 'photo.jpg');
  if (caption) form.append('caption', caption);

  const { data } = await classApi.post<{ message: ChatMessage }>(`/chat/threads/${threadId}/images`, form, {
    headers: { 'Content-Type': undefined as unknown as string },
  });

  return data.message;
}

// Pictures are fetched with the login cookie and kept in memory.
const pictures = new Map<string, Promise<string>>();

export function chatImageUrl(id: string): Promise<string> {
  const known = pictures.get(id);

  if (known) return known;

  const made = classApi
    .get<Blob>(`/chat/images/${id}`, { responseType: 'blob' })
    .then(({ data }) => URL.createObjectURL(data));

  pictures.set(id, made);
  made.catch(() => pictures.delete(id));

  return made;
}

/** Shrinks a chosen picture (longest side 1280 px, JPEG) so it is small to send. */
export async function shrinkPicture(file: File, longest = 1280): Promise<Blob> {
  const url = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();

      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('This file is not a picture the browser can open.'));
      el.src = url;
    });

    const scale = Math.min(1, longest / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');

    if (!context) throw new Error('Your browser cannot prepare the picture.');

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not prepare the picture.'))),
        'image/jpeg',
        0.84,
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}