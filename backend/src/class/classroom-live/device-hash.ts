// backend/src/class/classroom-live/device-hash.ts

import { createHash } from 'crypto';
import type { Request } from 'express';

/** SHA256(IP + User-Agent + salt): audits only, no personal data stored. */
export function computeDeviceHash(req: Request): string {
  const ip =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const ua = req.headers['user-agent'] ?? 'unknown';
  const salt = process.env.CLASSROOM_DEVICE_HASH_SALT ?? '';
  return createHash('sha256').update(`${ip}|${ua}|${salt}`).digest('hex');
}
