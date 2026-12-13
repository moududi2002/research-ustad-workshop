// frontend/src/lib/class/loginNext.ts
//
// "Come back here after login": the page someone tried to open is carried
// as /login?next=/class/admin/outreach/compose and opened after login.
// Only our own pages are allowed (no other sites, no login loop).

export function safeNext(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = String(raw).trim();

  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;
  if (/^\/(login|register|class\/change-password)(\/|\?|$)/.test(value)) return null;
  if (value.length > 1000) return null;

  return value;
}

// The `next` of the current address (client only).
export function currentNext(): string | null {
  if (typeof window === 'undefined') return null;
  return safeNext(new URLSearchParams(window.location.search).get('next'));
}

// The page being shown now, to come back to after login (client only).
export function herePath(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.pathname}${window.location.search}`;
}

export function withNext(base: string, next: string | null | undefined): string {
  const safe = safeNext(next);
  return safe ? `${base}?next=${encodeURIComponent(safe)}` : base;
}
