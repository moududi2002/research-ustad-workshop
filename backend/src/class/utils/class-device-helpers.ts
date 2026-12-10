// backend/src/class/utils/class-device-helpers.ts
//
// A short, readable description of a browser from its User-Agent text.
// Only for the "where am I logged in" list: it is a hint, not security.

export type DeviceKind = 'desktop' | 'mobile' | 'tablet' | 'unknown';

export interface DeviceInfo {
  browser: string;
  os: string;
  kind: DeviceKind;
}

// The header is user controlled: keep a limited, printable part only.
export function cleanUserAgent(value: unknown): string {
  return String(value ?? '')
    .replace(/[^\x20-\x7e]/g, '')
    .slice(0, 300);
}

export function describeDevice(userAgent: string): DeviceInfo {
  const ua = cleanUserAgent(userAgent);

  if (!ua) return { browser: 'Unknown browser', os: 'Unknown system', kind: 'unknown' };

  // Order matters: Edge and Opera also say "Chrome", Chrome also says "Safari".
  let browser = 'Unknown browser';

  if (/Edg(e|A|iOS)?\//.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera';
  else if (/SamsungBrowser\//.test(ua)) browser = 'Samsung Internet';
  else if (/Firefox\/|FxiOS\//.test(ua)) browser = 'Firefox';
  else if (/Chrome\/|CriOS\//.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua)) browser = 'Safari';

  let os = 'Unknown system';

  if (/Windows/.test(ua)) os = 'Windows';
  else if (/Android/.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
  else if (/Mac OS X|Macintosh/.test(ua)) os = 'macOS';
  else if (/CrOS/.test(ua)) os = 'ChromeOS';
  else if (/Linux|X11/.test(ua)) os = 'Linux';

  let kind: DeviceKind = 'desktop';

  if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) kind = 'tablet';
  else if (/Mobi|iPhone|iPod|Android/.test(ua)) kind = 'mobile';

  return { browser, os, kind };
}