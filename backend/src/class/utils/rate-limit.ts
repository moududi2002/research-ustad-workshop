// backend/src/class/utils/rate-limit.ts

import { HttpException, HttpStatus } from '@nestjs/common';

const buckets = new Map<string, { count: number; resetAt: number }>();

/**
 * Small in-memory fixed-window limiter (per backend process).
 * Throws 429 when `key` is used more than `limit` times in `windowMs`.
 */
export function throttle(
  key: string,
  limit: number,
  windowMs: number,
): void {
  const now = Date.now();

  // Occasional cleanup so the map cannot grow forever.
  if (buckets.size > 5000) {
    for (const [name, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(name);
    }
  }

  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  bucket.count += 1;

  if (bucket.count > limit) {
    const seconds = Math.ceil((bucket.resetAt - now) / 1000);

    throw new HttpException(
      `Too many requests. Please try again in ${seconds} seconds.`,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}