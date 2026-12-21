// src/lib/fc-batch01/live-scope.ts
//
// One set of classroom pages and content, several batches.
//
// The slides and student pages were written for Batch-01 and use slugs like
// "fc-batch01-class02-activity1". Batch-01 still runs them on the old
// classroom-backend. Later batches run the same content on the LMS backend
// (/api/classroom, socket namespace /classroom-live) under their own slug
// prefix, so each batch keeps its own answers:
//   on /classroom/rfc-2026/batch-02/…  fc-batch01-class02-activity1
//                                   →  rfc2026-b02-class02-activity1

const LEGACY_PREFIX = 'fc-batch01-';

export const LIVE_SCOPES = [{ path: '/classroom/rfc-2026/batch-02', prefix: 'rfc2026-b02-' }] as const;

/** Runs on the old classroom-backend (Batch-01). */
export const isLegacySlug = (slug: string) => slug.startsWith(LEGACY_PREFIX);

/** Converts a Batch-01 content slug to the batch of the page it is used on. */
export function liveSlug(slug: string, pathname?: string): string {
  if (!isLegacySlug(slug)) return slug;
  const path = pathname ?? (typeof window === 'undefined' ? '' : window.location.pathname);
  const scope = LIVE_SCOPES.find((s) => path === s.path || path.startsWith(`${s.path}/`));
  return scope ? scope.prefix + slug.slice(LEGACY_PREFIX.length) : slug;
}

/** The same conversion for a batch prefix (used for slide data). */
export function slugForPrefix(slug: string, prefix: string): string {
  return isLegacySlug(slug) ? prefix + slug.slice(LEGACY_PREFIX.length) : slug;
}
