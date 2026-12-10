// backend/src/class/utils/class-profile-helpers.ts
//
// Pure helpers of the profile page: nickname rules, picture checks and
// which picture to show.

import { ClassUser } from '../types/class.types';

export const NICKNAME_MAX = 30;
export const AVATAR_MAX_BYTES = 1024 * 1024;

export type AvatarInfo =
  | { kind: 'upload'; v: number }
  | { kind: 'url'; url: string }
  | null;

// Letters and marks (any language), digits, space and . ' _ - only.
const NICKNAME_PATTERN = /^[\p{L}\p{M}\p{N} .'_-]+$/u;

// Returns the cleaned nickname ('' = remove it), or null when it is not allowed.
export function cleanNickname(input: unknown): string | null {
  const value = String(input ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();

  if (value === '') return '';
  if (value.length > NICKNAME_MAX) return null;
  if (!NICKNAME_PATTERN.test(value)) return null;

  return value;
}

const startsWith = (buffer: Buffer, bytes: number[], offset = 0) =>
  buffer.length >= offset + bytes.length &&
  bytes.every((byte, index) => buffer[offset + index] === byte);

// What the bytes really are (the file name and the browser's type are not trusted).
export function detectAvatar(
  buffer: Buffer,
): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return 'image/jpeg';

  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return 'image/png';
  }

  if (
    startsWith(buffer, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(buffer, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return 'image/webp';
  }

  return null;
}

type PictureFields = Pick<ClassUser, 'avatarV' | 'photoUrl'>;

// An uploaded picture wins over the one from the main site.
export function avatarOf(user: PictureFields): AvatarInfo {
  if (user.avatarV) return { kind: 'upload', v: user.avatarV };
  if (user.photoUrl) return { kind: 'url', url: user.photoUrl };

  return null;
}

// Chat pictures: the same types as profile pictures.
export const CHAT_IMAGE_MAX_BYTES = 2 * 1024 * 1024;