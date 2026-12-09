// backend/src/class/services/class-backup.service.ts
//
// Backups of the LMS data (every class_* collection except short-lived login
// codes). Super Admin only.
//
// A backup is one encrypted file on the server's disk, plus a small
// plain-text meta file. Nothing here ever changes LMS data. Restoring is a
// separate, deliberate command (scripts/restore-class-backup.ts).
//
// .env:
//   CLASS_BACKUP_KEY          required, at least 16 characters (encrypts every backup)
//   CLASS_BACKUP_DIR          optional, default <app folder>/class-backups
//   CLASS_BACKUP_AUTO         optional, "true" turns on the automatic backup
//   CLASS_BACKUP_EVERY_HOURS  optional, default 24
//   CLASS_BACKUP_KEEP         optional, automatic backups to keep, default 14

import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassAuditService } from './class-audit.service';
import { BackupKind, BackupMeta, BackupStatus, BackupVerifyResult } from '../types/class-backup.types';
import { ClassSessionUser } from '../types/class.types';
import {
  BACKUP_COLLECTIONS,
  BackupError,
  backupKeyOk,
  decodeBackup,
  encodeBackup,
} from '../utils/class-backup-codec';

const ID_PATTERN = /^lms-\d{8}-\d{6}-[a-f0-9]{6}$/;
const FILE_EXT = '.rubak';
const META_EXT = '.json';

const clampInt = (raw: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
};

@Injectable()
export class ClassBackupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ClassBackupService.name);
  private running = false;
  private timer?: NodeJS.Timeout;
  private lastAutoError: { at: string; message: string } | null = null;

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
  ) {}

  /* ------------------------------------------------------------- settings */

  private key(): string | undefined {
    return process.env.CLASS_BACKUP_KEY;
  }

  private dir(): string {
    return process.env.CLASS_BACKUP_DIR || join(process.cwd(), 'class-backups');
  }

  private settings() {
    return {
      enabled: process.env.CLASS_BACKUP_AUTO === 'true',
      everyHours: clampInt(process.env.CLASS_BACKUP_EVERY_HOURS, 24, 1, 168),
      keep: clampInt(process.env.CLASS_BACKUP_KEEP, 14, 1, 90),
    };
  }

  /* ------------------------------------------------------------- schedule */

  onModuleInit(): void {
    if (process.env.CLASS_BACKUP_AUTO !== 'true') return;

    // Look every 15 minutes whether a backup is due. The first look is a
    // minute after start, so the database has finished starting.
    const first = setTimeout(() => void this.autoTick(), 60_000);
    first.unref();
    this.timer = setInterval(() => void this.autoTick(), 15 * 60_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  // Public so it can be tested. Makes a backup only when the newest automatic
  // one is older than the set interval.
  async autoTick(now = new Date()): Promise<boolean> {
    const settings = this.settings();

    if (!settings.enabled || !backupKeyOk(this.key()) || this.running) return false;

    try {
      const latest = (await this.readAll()).find((m) => m.kind === 'auto');

      if (latest && now.getTime() - new Date(latest.createdAt).getTime() < settings.everyHours * 3_600_000) {
        return false;
      }

      await this.create(null, 'auto');
      this.lastAutoError = null;
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.lastAutoError = { at: new Date().toISOString(), message };
      this.logger.error(`Automatic backup failed: ${message}`);
      await this.audit.record({
        action: 'backup.failed',
        actorName: 'System',
        actorRole: 'system',
        targetType: 'backup',
        targetLabel: 'Automatic backup',
        meta: { message: message.slice(0, 300) },
      });
      return false;
    }
  }

  /* ---------------------------------------------------------------- files */

  private async readAll(): Promise<BackupMeta[]> {
    let names: string[];

    try {
      names = await fs.readdir(this.dir());
    } catch {
      return [];
    }

    const rows: BackupMeta[] = [];

    for (const name of names) {
      if (!name.endsWith(META_EXT)) continue;

      const id = name.slice(0, -META_EXT.length);

      if (!ID_PATTERN.test(id)) continue;

      try {
        const meta = JSON.parse(await fs.readFile(join(this.dir(), name), 'utf8')) as BackupMeta;
        // The data file must still be there.
        await fs.access(join(this.dir(), id + FILE_EXT));
        rows.push(meta);
      } catch {
        // A meta without its data file (or the other way round) is skipped.
      }
    }

    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  // The ID must be in the real listing: nothing from the request is ever
  // joined into a path unchecked.
  private async find(id: string): Promise<BackupMeta> {
    const meta = ID_PATTERN.test(String(id)) ? (await this.readAll()).find((m) => m.id === id) : undefined;

    if (!meta) throw new NotFoundException('Backup not found');

    return meta;
  }

  /* ----------------------------------------------------------------- read */

  async status(): Promise<BackupStatus> {
    return {
      configured: backupKeyOk(this.key()),
      auto: this.settings(),
      includes: BACKUP_COLLECTIONS,
      rows: await this.readAll(),
      lastAutoError: this.lastAutoError,
    };
  }

  /* --------------------------------------------------------------- create */

  async create(user: ClassSessionUser | null, kind: BackupKind, ip?: string): Promise<BackupMeta> {
    const key = this.key();

    if (!backupKeyOk(key)) {
      throw new ConflictException('Backups are not set up. Add CLASS_BACKUP_KEY (at least 16 characters) to the server .env and restart.');
    }

    if (this.running) {
      throw new ConflictException('A backup is already running. Please wait a moment.');
    }

    this.running = true;

    try {
      const collections: Array<{ name: string; docs: any[] }> = [];

      for (const name of BACKUP_COLLECTIONS) {
        collections.push({ name, docs: await this.db.rawCollection(name).find({}).toArray() });
      }

      const now = new Date();
      const { file, header } = encodeBackup(collections, key, now);
      const stamp = now.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
      const id = `lms-${stamp}-${randomBytes(3).toString('hex')}`;
      const meta: BackupMeta = {
        id,
        kind,
        createdAt: now.toISOString(),
        createdByName: user ? user.fullName : 'System',
        size: file.length,
        docs: Object.values(header.collections).reduce((s, n) => s + n, 0),
        counts: header.collections,
      };

      await fs.mkdir(this.dir(), { recursive: true, mode: 0o700 });

      // Write to a temporary name first: a half-written file never looks like a backup.
      const target = join(this.dir(), id + FILE_EXT);
      await fs.writeFile(target + '.tmp', file, { mode: 0o600 });
      await fs.rename(target + '.tmp', target);
      await fs.writeFile(join(this.dir(), id + META_EXT), JSON.stringify(meta), { mode: 0o600 });

      await this.audit.record({
        action: kind === 'auto' ? 'backup.auto' : 'backup.created',
        ...(user ? this.audit.actor(user) : { actorName: 'System', actorRole: 'system' }),
        targetType: 'backup',
        targetId: id,
        targetLabel: id,
        meta: { docs: meta.docs, size: meta.size },
        ip,
      });

      if (kind === 'auto') {
        await this.prune();
      }

      return meta;
    } finally {
      this.running = false;
    }
  }

  // Only automatic backups are removed by themselves, and only the oldest ones
  // beyond the keep count. A manual backup stays until a Super Admin deletes it.
  private async prune(): Promise<void> {
    const autos = (await this.readAll()).filter((m) => m.kind === 'auto');

    for (const old of autos.slice(this.settings().keep)) {
      await this.removeFiles(old.id);
    }
  }

  private async removeFiles(id: string): Promise<void> {
    await fs.rm(join(this.dir(), id + FILE_EXT), { force: true });
    await fs.rm(join(this.dir(), id + META_EXT), { force: true });
  }

  /* ------------------------------------------------- download / verify / delete */

  async download(user: ClassSessionUser, id: string, ip?: string) {
    const meta = await this.find(id);
    const buffer = await fs.readFile(join(this.dir(), meta.id + FILE_EXT));

    await this.audit.record({
      action: 'backup.downloaded',
      ...this.audit.actor(user),
      targetType: 'backup',
      targetId: meta.id,
      targetLabel: meta.id,
      ip,
    });

    return { buffer, filename: `research-ustad-lms-${meta.id}${FILE_EXT}` };
  }

  // Reads the file back with the key and checks it is whole.
  async verify(user: ClassSessionUser, id: string, ip?: string): Promise<BackupVerifyResult> {
    const meta = await this.find(id);
    const key = this.key();
    let result: BackupVerifyResult;

    if (!backupKeyOk(key)) {
      result = { ok: false, reason: 'CLASS_BACKUP_KEY is not set on this server.' };
    } else {
      try {
        const content = decodeBackup(await fs.readFile(join(this.dir(), meta.id + FILE_EXT)), key);
        const docs = Object.values(content.header.collections).reduce((s, n) => s + n, 0);

        result = { ok: true, docs, collections: Object.keys(content.header.collections).length };
      } catch (error) {
        result = { ok: false, reason: error instanceof BackupError ? error.message : 'The file could not be read.' };
      }
    }

    await this.audit.record({
      action: 'backup.verified',
      ...this.audit.actor(user),
      targetType: 'backup',
      targetId: meta.id,
      targetLabel: meta.id,
      meta: { ok: result.ok },
      ip,
    });

    return result;
  }

  async remove(user: ClassSessionUser, id: string, ip?: string): Promise<{ deleted: true }> {
    const meta = await this.find(id);

    await this.removeFiles(meta.id);
    await this.audit.record({
      action: 'backup.deleted',
      ...this.audit.actor(user),
      targetType: 'backup',
      targetId: meta.id,
      targetLabel: meta.id,
      ip,
    });

    return { deleted: true };
  }
}