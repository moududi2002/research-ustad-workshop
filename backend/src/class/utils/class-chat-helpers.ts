// backend/src/class/utils/class-chat-helpers.ts

import { ObjectId } from 'mongodb';

export const CHAT_MAX_LENGTH = 2000;
export const CHAT_PAGE = 40;
export const CHAT_PREVIEW = 100;

// Plain text only: no control characters (they can hide text), Windows line
// ends become "\n", and long runs of empty lines are cut. The page shows the
// text as text, never as HTML.
export function cleanChatBody(value: unknown): string {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏‪-‮⁦-⁩]/g, '')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

export function chatPreview(body: string): string {
  const flat = body.replace(/\s+/g, ' ').trim();

  return flat.length > CHAT_PREVIEW ? `${flat.slice(0, CHAT_PREVIEW - 1)}…` : flat;
}

// One thread per pair: the two ids, sorted.
export function pairOf(a: ObjectId, b: ObjectId): ObjectId[] {
  return a.toHexString() < b.toHexString() ? [a, b] : [b, a];
}

export const pairKey = (pair: ObjectId[]) => pair.map((id) => id.toHexString()).join(':');