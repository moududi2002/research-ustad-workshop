// frontend/src/lib/class/dhakaTime.ts
//
// All class times are Bangladesh time (UTC+6), whatever the viewer's
// computer is set to.

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

// ISO string -> "YYYY-MM-DDTHH:mm" for <input type="datetime-local"> (Dhaka time).
export function toDhakaInput(iso: string | null | undefined): string {
  if (!iso) return '';

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return '';

  return new Date(date.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 16);
}

// "YYYY-MM-DDTHH:mm" (Dhaka time) -> ISO string, or null when empty.
export function fromDhakaInput(value: string): string | null {
  if (!value) return null;

  const date = new Date(`${value}:00+06:00`);

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function formatDhaka(iso: string | null | undefined): string {
  if (!iso) return 'Not scheduled';

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return 'Not scheduled';

  return `${new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Dhaka',
  }).format(date)} (UTC+6)`;
}

// Batch dates are stored as midnight UTC of the chosen day.
export function formatDay(iso: string | null | undefined): string {
  if (!iso) return '—';

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(date);
}

export function toDayInput(iso: string | null | undefined): string {
  return iso ? String(iso).slice(0, 10) : '';
}