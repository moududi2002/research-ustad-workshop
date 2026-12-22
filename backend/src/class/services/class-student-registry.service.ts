// backend/src/class/services/class-student-registry.service.ts
//
// One Student ID per person (by email): RU-2412-0001, RU-2412-0002 ...
//
// The ID is given in the order people registered (workshop registration time
// or Batch-01 confirmation time). Older registration IDs stay valid as
// "aliases": a student can still log in or sign up with them.
//
// sync() is safe to run any number of times. It only
//   - gives an ID to people who do not have one yet,
//   - links new registrations (more courses under the same email),
//   - moves an existing LMS account to the unified ID.
// IDs that were issued are never changed.

import { Injectable, Logger } from '@nestjs/common';

import { STUDENT_ID_PREFIX } from '../config/class-programs.config';
import { ClassDatabaseService } from '../database/class-database.service';
import {
  ClassStudentProgramEntry,
  ClassStudentRecord,
  ClassStudentSyncResult,
} from '../types/class-student-registry.types';
import { normalizeStudentId } from '../utils/class-helpers';
import { ClassAuditService } from './class-audit.service';
import {
  ClassProgramSourcesService,
  ProgramMember,
} from './class-program-sources.service';

interface Person {
  email: string;
  emailNormalized: string;
  fullName: string;
  phone?: string;
  university?: string;
  department?: string;
  academicStatus?: string;
  aliases: string[];
  programs: ClassStudentProgramEntry[];
  first: Date;
  firstRegistrationId: string;
}

const PROFILE_FIELDS = [
  'fullName',
  'phone',
  'university',
  'department',
  'academicStatus',
] as const;

const sameList = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

const programSignature = (list: ClassStudentProgramEntry[]) =>
  list
    .map((p) => `${p.key}:${p.registrationId}:${p.refId ?? ''}`)
    .sort()
    .join('|');

@Injectable()
export class ClassStudentRegistryService {
  private readonly logger = new Logger(ClassStudentRegistryService.name);

  private running?: Promise<ClassStudentSyncResult>;
  private lastRunAt = 0;

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly sources: ClassProgramSourcesService,
    private readonly audit: ClassAuditService,
  ) {}

  /* ------------------------------------------------------------ lookups */

  // By the unified ID or any older registration ID.
  async find(input: string): Promise<ClassStudentRecord | null> {
    const id = normalizeStudentId(input);

    if (!id) return null;

    return this.db
      .students()
      .findOne({ $or: [{ studentId: id }, { aliases: id }] });
  }

  async findByEmail(email: string): Promise<ClassStudentRecord | null> {
    const value = String(email || '').trim().toLowerCase();

    if (!value) return null;

    return this.db.students().findOne({ emailNormalized: value });
  }

  /* --------------------------------------------------------- serial ID */

  // The serial comes from one atomic counter, so two people registering at
  // the same moment can never receive the same number.
  async nextId(): Promise<string> {
    const result: any = await this.db.counters().findOneAndUpdate(
      { _id: 'student_id' },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after' },
    );

    const doc = result && 'value' in result ? result.value : result;
    const seq = Number(doc?.seq);

    if (!Number.isInteger(seq) || seq < 1) {
      throw new Error('Could not create the next Student ID.');
    }

    return `${STUDENT_ID_PREFIX}-${String(seq).padStart(4, '0')}`;
  }

  /* -------------------------------------------------------------- sync */

  // Runs sync unless one finished a moment ago.
  async syncIfStale(maxAgeMs = 30_000): Promise<void> {
    if (this.running) {
      await this.running;
      return;
    }

    if (Date.now() - this.lastRunAt < maxAgeMs) return;

    await this.sync();
  }

  async sync(): Promise<ClassStudentSyncResult> {
    if (this.running) return this.running;

    this.running = this.runSync().finally(() => {
      this.running = undefined;
      this.lastRunAt = Date.now();
    });

    return this.running;
  }

  // A registration was deleted: the person is no longer in that program. The
  // Student ID and the other programs stay.
  async forgetProgram(emailNormalized: string, key: string): Promise<void> {
    // A sync that started before the delete could write the program back.
    if (this.running) await this.running.catch(() => undefined);

    await this.db.students().updateOne(
      { emailNormalized },
      { $pull: { programs: { key } }, $set: { updatedAt: new Date() } },
    );
  }

  private group(members: ProgramMember[]): Person[] {
    const sorted = [...members].sort(
      (a, b) =>
        a.at.getTime() - b.at.getTime() ||
        a.registrationId.localeCompare(b.registrationId),
    );

    const people = new Map<string, Person>();

    for (const m of sorted) {
      let person = people.get(m.emailNormalized);

      if (!person) {
        person = {
          email: m.email,
          emailNormalized: m.emailNormalized,
          fullName: m.fullName,
          aliases: [],
          programs: [],
          first: m.at,
          firstRegistrationId: m.registrationId,
        };
        people.set(m.emailNormalized, person);
      }

      // Newer registrations win for the profile (the person may have
      // corrected a name or phone number).
      person.email = m.email;
      person.fullName = m.fullName || person.fullName;
      for (const field of ['phone', 'university', 'department', 'academicStatus'] as const) {
        if (m[field]) person[field] = m[field];
      }

      if (!person.aliases.includes(m.registrationId)) {
        person.aliases.push(m.registrationId);
      }

      // One entry per program (the earliest registration).
      if (!person.programs.some((p) => p.key === m.programKey)) {
        person.programs.push({
          key: m.programKey,
          registrationId: m.registrationId,
          at: m.at,
          ...(m.refId ? { refId: m.refId } : {}),
        });
      }
    }

    return [...people.values()];
  }

  private async runSync(): Promise<ClassStudentSyncResult> {
    const people = this.group(await this.sources.members());
    const students = this.db.students();

    const existing = new Map<string, ClassStudentRecord>(
      (await students.find({}).toArray()).map((r) => [r.emailNormalized, r]),
    );

    let created = 0;
    let updated = 0;

    // People who already have an ID: link new registrations, refresh profile.
    for (const person of people) {
      const record = existing.get(person.emailNormalized);

      if (!record) continue;

      const set: Record<string, unknown> = {};
      const aliases = [...new Set([...(record.aliases ?? []), ...person.aliases])];

      if (!sameList(aliases, record.aliases ?? [])) set.aliases = aliases;

      // Keep programs the person already had even if a source lost them.
      const kept = (record.programs ?? []).filter(
        (p) => !person.programs.some((n) => n.key === p.key),
      );
      const programs = [...person.programs, ...kept];

      if (programSignature(programs) !== programSignature(record.programs ?? [])) {
        set.programs = programs;
      }

      for (const field of PROFILE_FIELDS) {
        // What the student changed in the LMS stays.
        if (record.selfEdited?.includes(field)) continue;

        const value = (person as any)[field];

        if (value && value !== (record as any)[field]) set[field] = value;
      }

      if (person.email !== record.email) set.email = person.email;

      if (Object.keys(set).length > 0) {
        set.updatedAt = new Date();
        await students.updateOne({ _id: record._id }, { $set: set });
        Object.assign(record, set);
        updated += 1;
      }
    }

    // New people: IDs in the order they registered.
    const fresh = people
      .filter((p) => !existing.has(p.emailNormalized))
      .sort(
        (a, b) =>
          a.first.getTime() - b.first.getTime() ||
          a.firstRegistrationId.localeCompare(b.firstRegistrationId),
      );

    for (const person of fresh) {
      const record = await this.insertPerson(person);

      if (record) {
        existing.set(record.emailNormalized, record);
        created += 1;
      } else {
        // Someone else (another server) created it a moment ago.
        const again = await this.findByEmail(person.emailNormalized);
        if (again) existing.set(again.emailNormalized, again);
      }
    }

    const migrated = await this.migrateAccounts(existing);

    const result: ClassStudentSyncResult = {
      total: existing.size,
      created,
      updated,
      migrated,
      at: new Date(),
    };

    if (created > 0 || migrated > 0) {
      this.logger.log(
        `Student IDs: ${created} new, ${updated} updated, ${migrated} accounts moved (total ${existing.size}).`,
      );

      await this.audit.record({
        action: 'program.ids_synced',
        actorName: 'System',
        actorRole: 'system',
        targetType: 'student_ids',
        targetLabel: `${created} new, ${migrated} accounts moved`,
        meta: { created, updated, migrated, total: existing.size },
      });
    }

    return result;
  }

  private async insertPerson(
    person: Person,
  ): Promise<ClassStudentRecord | null> {
    const now = new Date();

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const studentId = await this.nextId();

      const doc: any = {
        studentId,
        email: person.email,
        emailNormalized: person.emailNormalized,
        fullName: person.fullName,
        aliases: person.aliases,
        programs: person.programs,
        createdAt: now,
        updatedAt: now,
      };

      for (const field of ['phone', 'university', 'department', 'academicStatus'] as const) {
        if (person[field]) doc[field] = person[field];
      }

      try {
        const result = await this.db.students().insertOne(doc);
        return { ...doc, _id: result.insertedId } as ClassStudentRecord;
      } catch (error: any) {
        if (error?.code !== 11000) throw error;

        // The email is taken: another server won. The ID is taken: the
        // counter was behind (for example after a restore). Try the next one.
        if (await this.findByEmail(person.emailNormalized)) return null;
      }
    }

    throw new Error('Could not find a free Student ID.');
  }

  // Existing LMS accounts move to the unified ID. Their old ID stays in
  // legacyStudentIds, and the copies kept in enrollments, attendance, exam
  // attempts and submissions follow. Issued certificates keep the ID that
  // was printed on them.
  private async migrateAccounts(
    byEmail: Map<string, ClassStudentRecord>,
  ): Promise<number> {
    const users = await this.db.users().find({ role: 'student' }).toArray();
    let migrated = 0;

    for (const user of users) {
      const record = byEmail.get(user.emailNormalized);

      if (!record) continue;

      const legacy = [
        ...new Set([
          ...(user.legacyStudentIds ?? []),
          ...(record.aliases ?? []),
          ...(user.studentId && user.studentId !== record.studentId
            ? [user.studentId]
            : []),
        ]),
      ];

      const idChanged = user.studentId !== record.studentId;
      const legacyChanged = !sameList(legacy, user.legacyStudentIds ?? []);

      if (!idChanged && !legacyChanged) continue;

      await this.db.users().updateOne(
        { _id: user._id },
        {
          $set: {
            studentId: record.studentId,
            legacyStudentIds: legacy,
            updatedAt: new Date(),
          },
        },
      );

      if (idChanged) {
        const copy = { $set: { studentId: record.studentId } };
        const filter = { userId: user._id };

        await this.db.enrollments().updateMany(filter, copy);
        await this.db.attendance().updateMany(filter, copy);
        await this.db.examAttempts().updateMany(filter, copy);
        await this.db.submissions().updateMany(filter, copy);
        migrated += 1;
      }
    }

    return migrated;
  }
}