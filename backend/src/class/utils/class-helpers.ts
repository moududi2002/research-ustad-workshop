// backend/src/class/utils/class-helpers.ts

import { randomInt } from 'crypto';

// j***n@g***.com style masking: enough to recognise, not enough to reuse.
export function maskEmail(email: string): string {
  const [local = '', domain = ''] = String(email).split('@');

  const maskPart = (value: string) => {
    if (value.length <= 2) return `${value[0] || ''}*`;
    return `${value[0]}${'*'.repeat(Math.min(value.length - 2, 6))}${value[value.length - 1]}`;
  };

  const dot = domain.lastIndexOf('.');
  const domainName = dot > 0 ? domain.slice(0, dot) : domain;
  const tld = dot > 0 ? domain.slice(dot) : '';

  return `${maskPart(local)}@${maskPart(domainName)}${tld}`;
}

// "ru 2412-0001", "RU2412-0001" and "RU-2412-0001" are the same ID.
// Older IDs (RU-WS01-0001, RU-RFC01-0001) only get spaces turned into "-".
export function normalizeStudentId(value: string): string {
  const text = String(value || '').trim().toUpperCase();
  const unified = /^RU[\s-]*(\d{4})[\s-]*(\d{4,})$/.exec(text);

  if (unified) {
    return `RU-${unified[1]}-${unified[2]}`;
  }

  return text.replace(/\s+/g, '-');
}

// At least 8 characters with a letter and a number.
export function isStrongPassword(value: string): boolean {
  return (
    typeof value === 'string' &&
    value.length >= 8 &&
    value.length <= 128 &&
    /[A-Za-z]/.test(value) &&
    /\d/.test(value)
  );
}

// 12 characters, letters and digits, without look-alikes (0/O, 1/l/I).
export function generateTemporaryPassword(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const all = letters + digits;

  const pick = (set: string) => set[randomInt(0, set.length)];

  const chars = [pick(letters), pick(letters), pick(digits), pick(digits)];

  while (chars.length < 12) chars.push(pick(all));

  // Fisher-Yates shuffle with a secure random source.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}