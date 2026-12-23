// backend/src/class/services/class-programs.service.ts
//
// Programs = the courses / workshops people register for on the site.
// A batch can be linked to a program; everyone registered for it (by email)
// is then enrolled automatically, as soon as they have an LMS account.

import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { UsaUndergradConfirmationService } from '../../course/usa-undergrad/services/usa-undergrad-confirmation.service';
import { PROGRAMS, programOf } from '../config/class-programs.config';
import { ClassDatabaseService } from '../database/class-database.service';
import { CreateProgramBatchDto } from '../dto/class-programs.dto';
import { ClassBatch } from '../types/class-academic.types';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassCoursesService } from './class-courses.service';
import { ClassEnrollmentsService } from './class-enrollments.service';
import {
  ClassProgramSourcesService,
  ProgramMember,
} from './class-program-sources.service';
import { ClassStudentRegistryService } from './class-student-registry.service';

const COUNTED = ['active', 'suspended', 'completed'];

export interface ProgramBatchSync {
  registered: number;
  withAccount: number;
  waiting: number;
  added: number;
  skipped: number;
  full: number;
}

@Injectable()
export class ClassProgramsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ClassProgramsService.name);

  private timers: NodeJS.Timeout[] = [];
  private ticking = false;

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly sources: ClassProgramSourcesService,
    private readonly registry: ClassStudentRegistryService,
    private readonly enrollments: ClassEnrollmentsService,
    private readonly courses: ClassCoursesService,
    private readonly audit: ClassAuditService,
    private readonly usaUndergrad: UsaUndergradConfirmationService,
  ) {}

  /* -------------------------------------------------------- automation */

  // Every few minutes: new registrations get a Student ID, and batches linked
  // to a program pick up everyone who registered. CLASS_PROGRAM_SYNC_MINUTES=0
  // turns the timer off (the admin "Sync" buttons still work).
  onModuleInit(): void {
    this.usaUndergrad.onConfirmed((email) =>
      this.registrationConfirmed('workshop-02', email),
    );

    const minutes = Number(process.env.CLASS_PROGRAM_SYNC_MINUTES ?? 10);

    if (!(minutes > 0)) return;

    const first = setTimeout(() => void this.tick(), 45_000);
    const every = setInterval(() => void this.tick(), minutes * 60_000);

    first.unref();
    every.unref();
    this.timers.push(first, every);
  }

  onModuleDestroy(): void {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
  }

  private async tick(): Promise<void> {
    if (this.ticking) return;

    this.ticking = true;

    try {
      await this.syncEverything();
    } catch (error) {
      this.logger.warn(
        `Program sync failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    } finally {
      this.ticking = false;
    }
  }

  // Student IDs first, then every linked batch that is not finished.
  async syncEverything() {
    const ids = await this.registry.sync();
    const members = await this.sources.members();
    const users = await this.studentUsers();

    const batches = await this.db
      .batches()
      .find({ programKey: { $exists: true }, status: { $ne: 'completed' } })
      .toArray();

    let added = 0;

    for (const batch of batches) {
      const result = await this.syncBatchWith(batch, members, users);
      added += result.added;
    }

    return { ids, batches: batches.length, added };
  }

  /* -------------------------------------------------------------- list */

  private async studentUsers() {
    return this.db.users().find({ role: 'student' }).toArray();
  }

  private emailsOf(members: ProgramMember[], key: string): Set<string> {
    return new Set(
      members.filter((m) => m.programKey === key).map((m) => m.emailNormalized),
    );
  }

  // The newest registration of each person in a program.
  private latestRegistration(
    members: ProgramMember[],
    key: string,
  ): Map<string, Date> {
    const latest = new Map<string, Date>();

    for (const m of members) {
      if (m.programKey !== key) continue;

      const seen = latest.get(m.emailNormalized);

      if (!seen || m.at > seen) latest.set(m.emailNormalized, m.at);
    }

    return latest;
  }

  async list() {
    const members = await this.sources.members();
    const users = await this.studentUsers();
    const accountEmails = new Set(users.map((u) => u.emailNormalized));

    const linked = await this.db
      .batches()
      .find({ programKey: { $exists: true } })
      .toArray();

    const courseIds = [...new Set(linked.map((b) => b.courseId.toHexString()))].map(
      (id) => new ObjectId(id),
    );

    const courseRows = courseIds.length
      ? await this.db.courses().find({ _id: { $in: courseIds } }).toArray()
      : [];

    const courseTitle = new Map(
      courseRows.map((c) => [c._id.toHexString(), c.title]),
    );

    const programs: Record<string, unknown>[] = [];

    for (const program of PROGRAMS) {
      const emails = this.emailsOf(members, program.key);
      const withAccount = [...emails].filter((e) => accountEmails.has(e)).length;

      const batches: Record<string, unknown>[] = [];

      for (const batch of linked.filter((b) => b.programKey === program.key)) {
        const enrolled = await this.db.enrollments().countDocuments({
          batchId: batch._id,
          status: { $in: COUNTED as any },
        });

        batches.push({
          id: batch._id.toHexString(),
          courseId: batch.courseId.toHexString(),
          courseTitle: courseTitle.get(batch.courseId.toHexString()) ?? '',
          name: batch.name,
          code: batch.code,
          status: batch.status,
          enrolled,
        });
      }

      programs.push({
        key: program.key,
        title: program.title,
        shortTitle: program.shortTitle,
        kind: program.kind,
        registered: emails.size,
        withAccount,
        waiting: emails.size - withAccount,
        batches,
      });
    }

    return {
      programs,
      students: { total: await this.db.students().countDocuments({}) },
    };
  }

  /* ------------------------------------------------------ batch <-> program */

  private async findBatch(id: string): Promise<ClassBatch> {
    const batch = await this.db
      .batches()
      .findOne({ _id: toObjectId(id, 'Batch') });

    if (!batch) throw new NotFoundException('Batch not found');

    return batch;
  }

  async createBatch(
    dto: CreateProgramBatchDto,
    actor: ClassSessionUser,
    ip: string,
  ) {
    if (!programOf(dto.programKey)) {
      throw new BadRequestException('Unknown program.');
    }

    // Same rules as a normal batch (course, code, dates, teachers ...).
    const { batch } = await this.courses.createBatch(dto, actor, ip);

    return this.link(batch.id, dto.programKey, actor, ip);
  }

  // programKey = null removes the link (students stay enrolled).
  async link(
    batchId: string,
    programKey: string | null,
    actor: ClassSessionUser,
    ip: string,
  ) {
    const batch = await this.findBatch(batchId);

    if (programKey !== null && !programOf(programKey)) {
      throw new BadRequestException('Unknown program.');
    }

    if (programKey === null) {
      await this.db.batches().updateOne(
        { _id: batch._id },
        { $unset: { programKey: '' }, $set: { updatedAt: new Date() } },
      );
      delete batch.programKey;
    } else {
      await this.db.batches().updateOne(
        { _id: batch._id },
        { $set: { programKey, updatedAt: new Date() } },
      );
      batch.programKey = programKey;
    }

    await this.audit.record({
      action: programKey ? 'program.linked' : 'program.unlinked',
      ...this.audit.actor(actor),
      targetType: 'batch',
      targetId: batch._id.toHexString(),
      targetLabel: batch.code,
      meta: { programKey },
      ip,
    });

    const sync = programKey ? await this.syncBatch(batch._id.toHexString()) : null;

    return {
      batch: {
        id: batch._id.toHexString(),
        courseId: batch.courseId.toHexString(),
        name: batch.name,
        code: batch.code,
        status: batch.status,
        programKey,
      },
      sync,
    };
  }

  /* ------------------------------------------------------------- sync */

  async syncBatch(
    batchId: string,
    actor?: ClassSessionUser,
    ip = '',
  ): Promise<ProgramBatchSync> {
    const batch = await this.findBatch(batchId);

    if (!batch.programKey) {
      throw new BadRequestException(
        'This batch is not linked to a program.',
      );
    }

    // IDs first, so the people who registered a moment ago are included.
    await this.registry.sync();

    const result = await this.syncBatchWith(
      batch,
      await this.sources.members(),
      await this.studentUsers(),
    );

    if (actor) {
      await this.audit.record({
        action: 'program.synced',
        ...this.audit.actor(actor),
        targetType: 'batch',
        targetId: batch._id.toHexString(),
        targetLabel: batch.code,
        meta: { ...result },
        ip,
      });
    }

    return result;
  }

  private async syncBatchWith(
    batch: ClassBatch,
    members: ProgramMember[],
    users: Awaited<ReturnType<ClassProgramsService['studentUsers']>>,
  ): Promise<ProgramBatchSync> {
    const emails = this.emailsOf(members, batch.programKey as string);
    const latest = this.latestRegistration(members, batch.programKey as string);
    const matched = users.filter((u) => emails.has(u.emailNormalized));
    const active = matched.filter((u) => u.status === 'active');

    const result = await this.enrollments.enrollFromProgram(
      batch,
      active.map((u) => ({
        userId: u._id,
        registeredAt: latest.get(u.emailNormalized) as Date,
      })),
    );

    return {
      registered: emails.size,
      withAccount: matched.length,
      waiting: emails.size - matched.length,
      added: result.added,
      skipped: result.skipped,
      full: result.full,
    };
  }

  // A student just made an account (or opened the portal): join every open
  // batch of the programs registered under their email. Never throws.
  async reconcileUser(userId: ObjectId): Promise<void> {
    try {
      const user = await this.db.users().findOne({ _id: userId });

      if (!user || user.role !== 'student' || user.status !== 'active') return;

      const record = await this.registry.findByEmail(user.emailNormalized);

      if (!record) return;

      const keys = record.programs.map((p) => p.key);

      if (keys.length === 0) return;

      const batches = await this.db
        .batches()
        .find({ programKey: { $in: keys }, status: { $ne: 'completed' } })
        .toArray();

      for (const batch of batches) {
        const entry = record.programs.find((p) => p.key === batch.programKey);

        if (!entry) continue;

        await this.enrollments.enrollFromProgram(batch, [
          { userId: user._id, registeredAt: entry.at },
        ]);
      }
    } catch (error) {
      this.logger.warn(
        `Program enrollment failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  // A payment was just confirmed: give the person their Student ID and, if
  // they already have an LMS account, put them in the program's batch now.
  async registrationConfirmed(
    programKey: string,
    email: string,
  ): Promise<void> {
    await this.registry.sync();

    let record = await this.registry.findByEmail(email);

    // sync() may have joined a run that started before this confirmation.
    if (!record?.programs.some((p) => p.key === programKey)) {
      await this.registry.sync();
      record = await this.registry.findByEmail(email);
    }

    if (!record) return;

    const user = await this.db
      .users()
      .findOne({ emailNormalized: record.emailNormalized, role: 'student' });

    if (user) await this.reconcileUser(user._id);
  }

  // An admin deleted someone's registration: forget the program and take the
  // student out of its batches. Returns how many batches they left.
  async registrationDeleted(
    programKey: string,
    email: string,
  ): Promise<number> {
    const emailNormalized = email.trim().toLowerCase();

    if (!emailNormalized) return 0;

    await this.registry.forgetProgram(emailNormalized, programKey);

    const user = await this.db
      .users()
      .findOne({ emailNormalized, role: 'student' });

    if (!user) return 0;

    const batches = await this.db.batches().find({ programKey }).toArray();

    return this.enrollments.removeForDeletedRegistration(
      batches.map((batch) => batch._id),
      user._id,
    );
  }

  /* ----------------------------------------------------------- student */

  // Student portal: the Student ID and every program registered under the
  // student's email, with the batch they are in.
  async mine(user: ClassSessionUser) {
    const userId = toObjectId(user.id, 'User');

    try {
      await this.registry.syncIfStale(5 * 60_000);
    } catch (error) {
      this.logger.warn(
        `Student ID sync failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    await this.reconcileUser(userId);

    const account = await this.db.users().findOne({ _id: userId });
    const record = await this.registry.findByEmail(user.email);

    const entries = record?.programs ?? [];
    const keys = entries.map((p) => p.key);

    const batches = keys.length
      ? await this.db
          .batches()
          .find({ programKey: { $in: keys } })
          .toArray()
      : [];

    const rows = batches.length
      ? await this.db
          .enrollments()
          .find({ userId, batchId: { $in: batches.map((b) => b._id) } })
          .toArray()
      : [];

    const state = new Map(rows.map((r) => [r.batchId.toHexString(), r.status]));

    return {
      studentId: account?.studentId ?? record?.studentId ?? user.studentId ?? null,
      olderIds: (record?.aliases ?? []).filter(
        (id) => id !== (account?.studentId ?? record?.studentId),
      ),
      programs: entries
        .map((entry) => {
          const meta = programOf(entry.key);

          if (!meta) return null;

          return {
            key: meta.key,
            title: meta.title,
            shortTitle: meta.shortTitle,
            kind: meta.kind,
            registrationId: entry.registrationId,
            registeredAt: entry.at,
            batches: batches
              .filter((b) => b.programKey === entry.key)
              .map((b) => ({
                id: b._id.toHexString(),
                name: b.name,
                code: b.code,
                status: b.status,
                enrollment: state.get(b._id.toHexString()) ?? null,
              })),
          };
        })
        .filter(Boolean),
    };
  }
}