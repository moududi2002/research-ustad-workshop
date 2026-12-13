// frontend/src/lib/class/outreachText.ts
//
// Client copies of the Mail & SMS text rules (the server has the same):
// {{variables}} with an optional fallback, SMS part counting and turning the
// editor's variable chips into {{key}} text and back.

import type { OutreachPerson, VariableKey } from './classOutreachApi';

export const VARIABLES: { key: VariableKey; label: string; hint: string }[] = [
  { key: 'name', label: 'Full name', hint: 'Abdullah Al Mamun' },
  { key: 'first_name', label: 'First name', hint: 'Abdullah' },
  { key: 'student_id', label: 'Student ID', hint: 'RU-2412-0001' },
  { key: 'registration_id', label: 'Registration ID', hint: 'RU-RFC01-0007' },
  { key: 'email', label: 'Email', hint: 'student@example.com' },
  { key: 'phone', label: 'Phone', hint: '01700000000' },
  { key: 'university', label: 'University', hint: 'University of Dhaka' },
  { key: 'department', label: 'Department', hint: 'Pharmacy' },
  { key: 'course', label: 'Course', hint: 'Research Foundation Course' },
  { key: 'batch', label: 'Batch', hint: 'Batch 01' },
];

export const variableLabel = (key: string) => VARIABLES.find((v) => v.key === key)?.label ?? key;

const TOKEN = /\{\{\s*([A-Za-z][A-Za-z0-9_ ]*?)\s*(?:\|\s*([^{}]*?)\s*)?\}\}/g;

const ALIASES: Record<string, VariableKey> = {
  fullname: 'name',
  firstname: 'first_name',
  studentid: 'student_id',
  id: 'student_id',
  registrationid: 'registration_id',
  regid: 'registration_id',
  mobile: 'phone',
  whatsapp: 'phone',
  dept: 'department',
};

export function variableKey(raw: string): VariableKey | null {
  const plain = raw.trim().toLowerCase().replace(/\s+/g, '_');
  const squeezed = plain.replace(/_/g, '');
  const direct = VARIABLES.find((v) => v.key === plain || v.key.replace(/_/g, '') === squeezed);
  return direct?.key ?? ALIASES[squeezed] ?? null;
}

export interface TokenUse {
  key: VariableKey;
  fallback: string;
}

export function tokensIn(...texts: (string | undefined | null)[]) {
  const used: TokenUse[] = [];
  const unknown = new Set<string>();

  for (const text of texts) {
    for (const match of String(text || '').matchAll(TOKEN)) {
      const key = variableKey(match[1]);
      if (key) used.push({ key, fallback: (match[2] ?? '').trim() });
      else unknown.add(match[1].trim());
    }
  }

  return { used, unknown: [...unknown] };
}

const NAME_PREFIXES = new Set(['md', 'mohammad', 'mohammed', 'muhammad', 'mohd', 'mst', 'most', 'mosammat', 'mossammat', 'sk', 'dr', 'mr', 'mrs', 'ms', 'miss']);

export function firstNameOf(fullName: string) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  return parts.find((p) => !NAME_PREFIXES.has(p.toLowerCase().replace(/\./g, ''))) ?? parts[0] ?? '';
}

export function valueOf(person: Partial<OutreachPerson> | null | undefined, key: VariableKey): string {
  if (!person) return '';
  switch (key) {
    case 'name':
      return person.name ?? '';
    case 'first_name':
      return firstNameOf(person.name ?? '');
    case 'student_id':
      return person.studentId ?? '';
    case 'registration_id':
      return person.registrationId ?? '';
    default:
      return (person[key] as string | undefined) ?? '';
  }
}

export function fillText(text: string, person: Partial<OutreachPerson> | null | undefined) {
  return String(text || '').replace(TOKEN, (whole, raw: string, fallback?: string) => {
    const key = variableKey(raw);
    if (!key) return whole;
    return valueOf(person, key).trim() || (fallback ?? '').trim();
  });
}

/* ----------------------------------------------------------------- sms */

const GSM = new Set(
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà'.split(''),
);
const GSM_EXTRA = new Set('^{}\\[~]|€'.split(''));

export function smsInfo(text: string) {
  const chars = [...String(text || '')];
  const unicode = chars.some((c) => !GSM.has(c) && !GSM_EXTRA.has(c));
  const length = unicode ? chars.length : chars.reduce((n, c) => n + (GSM_EXTRA.has(c) ? 2 : 1), 0);
  const single = unicode ? 70 : 160;
  const multi = unicode ? 67 : 153;
  const parts = length === 0 ? 0 : length <= single ? 1 : Math.ceil(length / multi);
  const perPart = parts <= 1 ? single : multi;
  const left = parts === 0 ? single : parts * perPart - length;

  return { length, unicode, parts, perPart, left };
}

/* ------------------------------------------------------- editor chips */

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function chipHtml(key: VariableKey, fallback = '') {
  const label = variableLabel(key);
  return `<span class="ru-var" contenteditable="false" data-var="${key}" data-fallback="${escapeHtml(fallback)}">${escapeHtml(label)}${fallback ? `<i> · ${escapeHtml(fallback)}</i>` : ''}</span>`;
}

// Stored HTML ({{name}}) -> editor HTML (chips).
export function toEditorHtml(html: string) {
  return String(html || '').replace(TOKEN, (whole, raw: string, fallback?: string) => {
    const key = variableKey(raw);
    return key ? chipHtml(key, (fallback ?? '').trim()) : whole;
  });
}

// Editor DOM -> stored HTML (chips become {{key}} / {{key|fallback}}).
export function fromEditorElement(element: HTMLElement) {
  const copy = element.cloneNode(true) as HTMLElement;
  copy.querySelectorAll<HTMLElement>('span[data-var]').forEach((chip) => {
    const key = chip.dataset.var ?? '';
    const fallback = (chip.dataset.fallback ?? '').replace(/[{}|]/g, '').trim();
    chip.replaceWith(document.createTextNode(`{{${key}${fallback ? `|${fallback}` : ''}}}`));
  });
  return copy.innerHTML;
}

export function htmlHasText(html: string) {
  return String(html || '').replace(/<[^>]+>/g, '').replace(/&nbsp;|\s/g, '').length > 0;
}

/* ------------------------------------------------------------ people */

export const EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/;

export function validPhone(value: string) {
  let number = String(value || '').replace(/[^\d+]/g, '');
  if (number.startsWith('+')) number = number.slice(1);
  if (number.startsWith('00880')) number = number.slice(2);
  if (number.startsWith('01') && number.length === 11) number = `88${number}`;
  if (/^1[3-9]\d{8}$/.test(number)) number = `880${number}`;
  return /^8801[3-9]\d{8}$/.test(number);
}

export function reachable(person: OutreachPerson, channel: 'email' | 'sms') {
  return channel === 'email' ? EMAIL_RE.test(person.email) : validPhone(person.phone);
}
