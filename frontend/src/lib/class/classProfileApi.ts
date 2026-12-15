// frontend/src/lib/class/classProfileApi.ts
//
// "My profile": details (students edit their own), nickname and picture.

import { classApi, type ClassRole } from './classApi';

// Which picture to show for a person.
export type AvatarInfo =
  | { kind: 'upload'; v: number }
  | { kind: 'url'; url: string }
  | null;

export interface MyProfile {
  id: string;
  role: ClassRole;
  nickname: string;
  nicknameMax: number;
  avatar: AvatarInfo;
  // Fixed: shown, never edited here.
  details: {
    fullName: string;
    email: string;
    phone: string | null;
    studentId: string | null;
    university: string | null;
    department: string | null;
    academicStatus: string | null;
    programs: { key: string; registrationId: string }[];
    profileUrl: string | null;
    joinedAt: string;
  };
  // Students only (older servers: missing).
  editable?: { canChangeName: boolean; academicStatuses: string[] } | null;
}

export type DetailField = 'fullName' | 'phone' | 'university' | 'department' | 'academicStatus';

export async function saveMyDetails(changes: Partial<Record<DetailField, string>>) {
  const { data } = await classApi.patch<{ changed: DetailField[] }>('/profile/details', changes);
  return data.changed;
}

export interface EmailRequest {
  id: string;
  newEmail: string;
  reason: string;
  status: 'pending' | 'approved' | 'done' | 'rejected' | 'cancelled';
  note: string | null;
  createdAt: string;
  decidedAt: string | null;
  codeSentAt: string | null;
  completedAt: string | null;
}

export async function getMyEmailRequest() {
  const { data } = await classApi.get<EmailRequest | null>('/profile/email-request');
  return data || null;
}

export async function requestEmailChange(newEmail: string, reason: string) {
  const { data } = await classApi.post<EmailRequest>('/profile/email-request', { newEmail, reason });
  return data;
}

export async function cancelEmailChange() {
  const { data } = await classApi.delete<EmailRequest>('/profile/email-request');
  return data;
}

export async function sendEmailChangeCode() {
  const { data } = await classApi.post<{ sentTo: string; minutes: number }>('/profile/email-request/code');
  return data;
}

export async function confirmEmailChange(code: string) {
  const { data } = await classApi.post<{ email: string }>('/profile/email-request/confirm', { code });
  return data;
}

/* Admin: email requests and the name-change permission. */

export interface AdminEmailRequest extends EmailRequest {
  userId: string;
  studentId: string | null;
  fullName: string;
  currentEmail: string;
  decidedByName: string | null;
}

export async function listEmailRequests(status: string) {
  const { data } = await classApi.get<{ rows: AdminEmailRequest[]; pending: number }>('/profile/requests', {
    params: status ? { status } : {},
  });
  return data;
}

export async function decideEmailRequest(id: string, approve: boolean, note: string) {
  const { data } = await classApi.post<AdminEmailRequest>(`/profile/requests/${id}/decide`, { approve, note });
  return data;
}

export interface NameLockStudent {
  id: string;
  fullName: string;
  email: string;
  studentId: string | null;
  canChangeName: boolean;
}

export async function searchStudentsForName(q: string) {
  const { data } = await classApi.get<NameLockStudent[]>('/profile/students', { params: { q } });
  return data;
}

export async function allowNameChange(userId: string) {
  await classApi.post(`/profile/students/${userId}/allow-name-change`);
}

// Sent after the profile changed, so the menu updates without a reload.
export const PROFILE_CHANGED = 'class:profile-changed';

export async function getMyProfile() {
  const { data } = await classApi.get<MyProfile>('/profile');
  return data;
}

export async function saveNickname(nickname: string) {
  const { data } = await classApi.patch<{ nickname: string }>('/profile', { nickname });
  return data.nickname;
}

export async function uploadAvatar(file: Blob) {
  const form = new FormData();

  form.append('file', file, 'avatar.jpg');

  const { data } = await classApi.post<{ avatar: AvatarInfo }>('/profile/avatar', form, {
    // The browser sets the multipart boundary itself.
    headers: { 'Content-Type': undefined as unknown as string },
  });

  return data.avatar;
}

export async function removeAvatar() {
  const { data } = await classApi.delete<{ avatar: AvatarInfo }>('/profile/avatar');
  return data.avatar;
}

/* Uploaded pictures are fetched with the login cookie and kept in memory, one per version. */
const pictures = new Map<string, Promise<string>>();


export function avatarObjectUrl(userId: string, v: number): Promise<string> {
  const key = `${userId}:${v}`;
  const known = pictures.get(key);

  if (known) return known;

  const made = classApi
    .get<Blob>(
      `/profile/avatar/${userId}?v=${encodeURIComponent(String(v))}`,
      { responseType: 'blob' },
    )
    .then(({ data }) => URL.createObjectURL(data));

  pictures.set(key, made);
  made.catch(() => pictures.delete(key));

  return made;
}


/** Shrinks a chosen picture to a centered 256x256 JPEG (small and square). */
export async function squarePicture(file: File, size = 256): Promise<Blob> {
  const url = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();

      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('This file is not a picture the browser can open.'));
      el.src = url;
    });

    const side = Math.min(image.naturalWidth, image.naturalHeight);

    if (!side) throw new Error('This file is not a picture the browser can open.');

    const canvas = document.createElement('canvas');

    canvas.width = size;
    canvas.height = size;

    const context = canvas.getContext('2d');

    if (!context) throw new Error('Your browser cannot prepare the picture.');

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size, size);
    context.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );

    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not prepare the picture.'))),
        'image/jpeg',
        0.86,
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}