// backend/src/class/utils/class-schedule-helpers.ts

export const JOIN_OPENS_BEFORE_MINUTES = 15;
export const JOIN_CLOSES_AFTER_MINUTES = 60;
export const DEFAULT_CLASS_MINUTES = 90;

const MINUTE = 60 * 1000;

export interface JoinWindow {
  opensAt: Date | null;
  endsAt: Date | null;
  closesAt: Date | null;
  open: boolean;
}

/**
 * A class link is shown from 15 minutes before the start until 60 minutes
 * after the planned end, and only for a scheduled class.
 */
export function joinWindow(
  session: {
    startsAt?: Date | null;
    durationMinutes?: number | null;
    status: string;
  },
  now: Date,
): JoinWindow {
  if (!session.startsAt) {
    return { opensAt: null, endsAt: null, closesAt: null, open: false };
  }

  const start = session.startsAt.getTime();
  const duration = (session.durationMinutes || DEFAULT_CLASS_MINUTES) * MINUTE;

  const opensAt = new Date(start - JOIN_OPENS_BEFORE_MINUTES * MINUTE);
  const endsAt = new Date(start + duration);
  const closesAt = new Date(endsAt.getTime() + JOIN_CLOSES_AFTER_MINUTES * MINUTE);

  return {
    opensAt,
    endsAt,
    closesAt,
    open:
      session.status === 'scheduled' &&
      now.getTime() >= opensAt.getTime() &&
      now.getTime() <= closesAt.getTime(),
  };
}

// Only plain https links, no embedded credentials, not too long.
export function normalizeHttpsUrl(input: unknown): string | null {
  const value = String(input ?? '').trim();

  if (!value || value.length > 500) return null;

  try {
    const url = new URL(value);

    if (url.protocol !== 'https:' || url.username || url.password) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
]);

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// Accepts a watch / share / embed / live / shorts link or the bare 11
// character id. Returns the id, or null.
export function parseYoutubeId(input: unknown): string | null {
  const value = String(input ?? '').trim();

  if (VIDEO_ID.test(value)) return value;

  try {
    const url = new URL(value);

    if (url.protocol !== 'https:' || !YOUTUBE_HOSTS.has(url.hostname)) {
      return null;
    }

    let id: string | null = null;

    if (url.hostname === 'youtu.be') {
      id = url.pathname.split('/')[1] || null;
    } else if (url.pathname === '/watch') {
      id = url.searchParams.get('v');
    } else {
      const match = url.pathname.match(/^\/(?:embed|live|shorts|v)\/([^/?#]+)/);
      id = match ? match[1] : null;
    }

    return id && VIDEO_ID.test(id) ? id : null;
  } catch {
    return null;
  }
}