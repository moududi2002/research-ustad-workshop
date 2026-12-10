// backend/src/class/utils/class-backup-codec.ts
//
// File format of an LMS backup, and the restore logic. No Nest, no database
// connection here, so the same code serves the Backup page and the restore
// command.
//
// A backup file is:
//   "RUBK1\n" + salt(16) + iv(12) + authTag(16) + AES-256-GCM(gzip(NDJSON))
// NDJSON: line 1 = header, then one line per document: {"c": collection, "d": EJSON document}.
// EJSON keeps ObjectId and Date as they are, so a restore gives back the
// same documents.

import { BSON } from 'mongodb';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';
import { gunzipSync, gzipSync } from 'zlib';

import { CLASS_COLLECTIONS } from '../config/class.constants';

export const BACKUP_FORMAT = 'ru-lms-backup';
export const BACKUP_VERSION = 1;
const MAGIC = Buffer.from('RUBK1\n', 'utf8');

// Short-lived login codes are not worth keeping. Everything else is.
export const BACKUP_EXCLUDED: string[] = [
  CLASS_COLLECTIONS.otps,
  CLASS_COLLECTIONS.passwordResets,
  // Who is logged in where: temporary, and it holds IP addresses.
  CLASS_COLLECTIONS.loginSessions,
  // Small profile pictures (binary). People can upload them again.
  CLASS_COLLECTIONS.avatars,
  // Pictures sent in messages (binary).
  CLASS_COLLECTIONS.chatImages,
];

export const BACKUP_COLLECTIONS: string[] = Object.values(CLASS_COLLECTIONS).filter(
  (name) => !BACKUP_EXCLUDED.includes(name),
);

export interface BackupHeader {
  format: string;
  version: number;
  createdAt: string;
  collections: Record<string, number>;
}

export interface BackupContent {
  header: BackupHeader;
  docs: Record<string, any[]>;
}

export class BackupError extends Error {}

export function backupKeyOk(key: string | undefined): key is string {
  return typeof key === 'string' && key.length >= 16;
}

function deriveKey(passphrase: string, salt: Buffer): Buffer {
  return scryptSync(passphrase, salt, 32);
}

export function encodeBackup(
  collections: Array<{ name: string; docs: any[] }>,
  passphrase: string,
  createdAt = new Date(),
): { file: Buffer; header: BackupHeader } {
  if (!backupKeyOk(passphrase)) {
    throw new BackupError('The backup key must be at least 16 characters.');
  }

  const header: BackupHeader = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: createdAt.toISOString(),
    collections: Object.fromEntries(collections.map((c) => [c.name, c.docs.length])),
  };

  const lines: string[] = [JSON.stringify(header)];

  for (const col of collections) {
    for (const doc of col.docs) {
      lines.push(`{"c":${JSON.stringify(col.name)},"d":${BSON.EJSON.stringify(doc, { relaxed: false })}}`);
    }
  }

  const packed = gzipSync(Buffer.from(lines.join('\n'), 'utf8'));
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', deriveKey(passphrase, salt), iv);
  const body = Buffer.concat([cipher.update(packed), cipher.final()]);

  return { file: Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body]), header };
}

export function decodeBackup(file: Buffer, passphrase: string): BackupContent {
  if (file.length < MAGIC.length + 44 || !file.subarray(0, MAGIC.length).equals(MAGIC)) {
    throw new BackupError('This is not a Research Ustad LMS backup file.');
  }

  if (!backupKeyOk(passphrase)) {
    throw new BackupError('The backup key must be at least 16 characters.');
  }

  let at = MAGIC.length;
  const salt = file.subarray(at, (at += 16));
  const iv = file.subarray(at, (at += 12));
  const tag = file.subarray(at, (at += 16));
  const body = file.subarray(at);

  let text: string;

  try {
    const decipher = createDecipheriv('aes-256-gcm', deriveKey(passphrase, salt), iv);
    decipher.setAuthTag(tag);
    text = gunzipSync(Buffer.concat([decipher.update(body), decipher.final()])).toString('utf8');
  } catch {
    // Wrong key and a damaged file look the same on purpose.
    throw new BackupError('Wrong backup key, or the file is damaged.');
  }

  const [headLine, ...rest] = text.split('\n');
  let header: BackupHeader;

  try {
    header = JSON.parse(headLine);
  } catch {
    throw new BackupError('The backup header is unreadable.');
  }

  if (header.format !== BACKUP_FORMAT || header.version !== BACKUP_VERSION) {
    throw new BackupError('This backup was made by a different version and cannot be read.');
  }

  const docs: Record<string, any[]> = {};

  for (const name of Object.keys(header.collections)) {
    docs[name] = [];
  }

  for (const line of rest) {
    if (!line) continue;

    const row = BSON.EJSON.parse(line, { relaxed: false }) as { c: string; d: any };

    if (!docs[row.c]) {
      throw new BackupError(`The backup holds an unexpected collection (${row.c}).`);
    }

    docs[row.c].push(row.d);
  }

  for (const [name, count] of Object.entries(header.collections)) {
    if (docs[name].length !== count) {
      throw new BackupError(`The backup is incomplete (${name}: ${docs[name].length} of ${count}).`);
    }
  }

  return { header, docs };
}

/* ----------------------------------------------------------------- restore */

// The few methods restore needs, so a real MongoDB collection fits.
export interface RestoreCollection {
  countDocuments(filter?: any): Promise<number>;
  deleteMany(filter: any): Promise<unknown>;
  insertMany(docs: any[], options?: any): Promise<unknown>;
}

export interface RestorePlanRow {
  collection: string;
  inBackup: number;
  now: number;
}

export interface RestoreResult {
  applied: boolean;
  mode: 'empty' | 'replace';
  rows: RestorePlanRow[];
}

export async function restoreBackup(
  collectionOf: (name: string) => RestoreCollection,
  content: BackupContent,
  options: { replace?: boolean; apply?: boolean },
): Promise<RestoreResult> {
  const allowed = new Set(BACKUP_COLLECTIONS);
  const names = Object.keys(content.header.collections);

  // The file decides nothing about where data goes: only known LMS collections.
  for (const name of names) {
    if (!allowed.has(name)) {
      throw new BackupError(`Refusing to restore an unknown collection (${name}).`);
    }
  }

  const rows: RestorePlanRow[] = [];

  for (const name of names) {
    rows.push({
      collection: name,
      inBackup: content.docs[name].length,
      now: await collectionOf(name).countDocuments({}),
    });
  }

  const mode = options.replace ? 'replace' : 'empty';

  if (mode === 'empty') {
    const busy = rows.filter((r) => r.now > 0).map((r) => r.collection);

    if (busy.length && options.apply) {
      throw new BackupError(
        `These collections already hold data: ${busy.join(', ')}. Restore into an empty database, or run again with --replace to overwrite them.`,
      );
    }
  }

  if (!options.apply) {
    return { applied: false, mode, rows };
  }

  for (const name of names) {
    const col = collectionOf(name);
    const docs = content.docs[name];

    if (mode === 'replace') {
      await col.deleteMany({});
    }

    for (let i = 0; i < docs.length; i += 500) {
      await col.insertMany(docs.slice(i, i + 500), { ordered: true });
    }
  }

  return { applied: true, mode, rows };
}