// backend/src/class/services/class-change-watcher.service.ts
//
// Instant notifications. The bell is built from what already exists in the
// database (notices, new content, grades, forum ...), so there is no single
// place that "creates a notification". Instead this watches those collections
// (a MongoDB change stream, the same way the Batch-01 admin page works) and,
// when something relevant changed, tells every connected browser to refresh
// its bell. Many changes in a short time give one refresh. Without a replica
// set the watch cannot start; the bell then refreshes by itself every
// 90 seconds, as before.

import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ChangeStream } from 'mongodb';

import { CLASS_COLLECTIONS } from '../config/class.constants';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassRealtimeService } from './class-realtime.service';

const C = CLASS_COLLECTIONS;
const DEBOUNCE_MS = 2000;
const RETRY_MS = 30_000;

// Changes of these always matter.
const ALWAYS = new Set<string>([
  C.notices,
  C.resources,
  C.exams,
  C.assignments,
  C.forumThreads,
  C.forumPosts,
  C.certificates,
]);

// Busy collections (answers are saved while a student writes): only these changes matter.
const ONLY_FIELDS: Record<string, string[]> = {
  [C.examAttempts]: ['gradedAt', 'evaluation', 'submittedAt'],
  [C.submissions]: ['gradedAt', 'marks', 'returnedAt', 'submittedAt'],
};

export interface ChangeLike {
  operationType?: string;
  ns?: { coll?: string };
  updateDescription?: { updatedFields?: Record<string, unknown> };
}

// Pure: does this change affect somebody's notifications?
export function isRelevantChange(change: ChangeLike): boolean {
  const coll = change.ns?.coll ?? '';
  const type = change.operationType ?? '';

  if (!['insert', 'update', 'replace'].includes(type)) return false;

  if (ALWAYS.has(coll)) return true;

  const fields = ONLY_FIELDS[coll];

  if (!fields) return false;
  if (type !== 'update') return type === 'insert' && coll === C.submissions;

  const changed = Object.keys(change.updateDescription?.updatedFields ?? {});

  return changed.some((key) => fields.some((field) => key === field || key.startsWith(`${field}.`)));
}

@Injectable()
export class ClassChangeWatcher implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ClassChangeWatcher.name);
  private stream?: ChangeStream;
  private stopped = false;
  private debounce: ReturnType<typeof setTimeout> | null = null;
  private retry: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly realtime: ClassRealtimeService,
  ) {}

  onModuleInit() {
    // Never hold up the start of the application.
    void this.start();
  }

  onModuleDestroy() {
    this.stopped = true;

    if (this.debounce) clearTimeout(this.debounce);
    if (this.retry) clearTimeout(this.retry);

    void this.stream?.close().catch(() => undefined);
  }

  // Called for every change (also by the tests).
  onChange(change: ChangeLike) {
    if (!isRelevantChange(change) || this.debounce) return;

    this.debounce = setTimeout(() => {
      this.debounce = null;
      this.realtime.broadcast('notify:refresh');
    }, DEBOUNCE_MS);
    this.debounce.unref?.();
  }

  private async start() {
    if (this.stopped || typeof (this.db as any).watchChanges !== 'function') return;

    try {
      const names = [...ALWAYS, ...Object.keys(ONLY_FIELDS)];
      const stream = this.db.watchChanges([
        { $match: { 'ns.coll': { $in: names }, operationType: { $in: ['insert', 'update', 'replace'] } } },
      ]);

      this.stream = stream;
      stream.on('change', (change) => this.onChange(change as ChangeLike));
      stream.on('error', (error) => this.again(error));
      stream.on('close', () => this.again());
      this.logger.log('Watching class collections for instant notifications');
    } catch (error) {
      this.again(error);
    }
  }

  private again(error?: unknown) {
    if (this.stopped || this.retry) return;

    if (error) {
      this.logger.warn(`Change watch stopped: ${error instanceof Error ? error.message : String(error)}`);
    }

    this.retry = setTimeout(() => {
      this.retry = null;
      void this.start();
    }, RETRY_MS);
    this.retry.unref?.();
  }
}