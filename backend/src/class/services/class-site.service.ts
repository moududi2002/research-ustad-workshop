// backend/src/class/services/class-site.service.ts
//
// What the main website (researchustad.org) reads from the LMS:
//
//   programs()  every course / workshop with its fee, dates and the number of
//               registered students. Numbers only, never a person. Public.
//   teachers()  active Teacher accounts, for the teacher picker in the main
//               website's dashboard. Only for its admins (SiteAdminGuard).
//   photo()     the picture of one active teacher, shown on a course page.
//
// Nothing is written here.

import { Injectable, NotFoundException } from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { Batch01DatabaseService } from '../../course/batch-01/database/batch-01-database.service';
import { Batch01SettingsService } from '../../course/batch-01/services/batch-01-settings.service';
import { Batch02SettingsService } from '../../course/batch-02/services/batch-02-settings.service';
import { UsaUndergradSettingsService } from '../../course/usa-undergrad/services/usa-undergrad-settings.service';
import { WORKSHOP_ORIGIN } from '../../common/allowed-origins';
import { PROGRAMS } from '../config/class-programs.config';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassProgramSourcesService } from './class-program-sources.service';

const CACHE_MS = 60_000;

// The first paid course. It is not an LMS program and has no settings page,
// so only its number of students is known here.
const COURSE_01 = {
  key: 'course-01',
  title: 'Research Article Writing & Academic Publishing Guidelines',
  shortTitle: 'Course-01',
  kind: 'course',
  page: 'research-article-writing-academic-publishing-guidelines',
} as const;

type PublicSettings = Awaited<
  ReturnType<Batch02SettingsService['getPublicSettings']>
>;

export interface SiteProgram {
  key: string;
  title: string;
  batch: string;
  kind: string;
  url: string;
  registered: number;
  // null = this program has no settings here (the main website keeps its own).
  settings: {
    currency: string;
    fee: number;
    regularFee: number;
    earlyBirdEndsAt: Date | null;
    opensAt: Date | null;
    closesAt: Date | null;
    startsAt: Date | null;
    isOpen: boolean;
    closedReason: string | null;
  } | null;
}

@Injectable()
export class ClassSiteService {
  private cache?: { at: number; programs: Promise<SiteProgram[]> };

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly courseDb: Batch01DatabaseService,
    private readonly sources: ClassProgramSourcesService,
    private readonly batch01: Batch01SettingsService,
    private readonly batch02: Batch02SettingsService,
    private readonly usaUndergrad: UsaUndergradSettingsService,
  ) {}

  /* -------------------------------------------------------- programs */

  // Public, so many visitors at once cause one read a minute at most.
  async programs(): Promise<SiteProgram[]> {
    if (!this.cache || Date.now() - this.cache.at > CACHE_MS) {
      const programs = this.readPrograms();
      this.cache = { at: Date.now(), programs };

      // A failed read is not remembered.
      programs.catch(() => {
        if (this.cache?.programs === programs) this.cache = undefined;
      });
    }

    return this.cache.programs;
  }

  private async readPrograms(): Promise<SiteProgram[]> {
    const [members, course01, ...settings] = await Promise.all([
      this.sources.members(),
      this.course01Students(),
      this.settingsOf('rfc-2026', () => this.batch01.getPublicSettings()),
      this.settingsOf('rfc-2026-b02', () => this.batch02.getPublicSettings()),
      this.settingsOf('workshop-02', () => this.usaUndergrad.getPublicSettings()),
    ]);

    const settingsByKey = new Map(settings);

    // One person counts once, however often they registered.
    const people = new Map<string, Set<string>>();

    for (const member of members) {
      const emails = people.get(member.programKey) ?? new Set<string>();
      emails.add(member.emailNormalized);
      people.set(member.programKey, emails);
    }

    return [...PROGRAMS, COURSE_01].map((program) => ({
      key: program.key,
      title: program.title,
      batch: program.shortTitle,
      kind: program.kind,
      url: `${WORKSHOP_ORIGIN}/${program.page}`,
      registered:
        program.key === COURSE_01.key
          ? course01
          : (people.get(program.key)?.size ?? 0),
      settings: settingsByKey.get(program.key) ?? null,
    }));
  }

  private async settingsOf(
    key: string,
    read: () => Promise<unknown>,
  ): Promise<[string, SiteProgram['settings']]> {
    const { pricing, dates, registration } = (await read()) as PublicSettings;

    return [
      key,
      {
        currency: pricing.currency,
        fee: pricing.currentFee,
        regularFee: pricing.regularFee,
        earlyBirdEndsAt: dates.earlyBirdEndsAt ?? null,
        // Batch-01 has no opening date.
        opensAt: dates.registrationOpensAt ?? null,
        closesAt: dates.registrationClosesAt ?? null,
        startsAt: dates.courseStartAt ?? null,
        isOpen: registration.isOpen,
        closedReason: registration.closedReason,
      },
    ];
  }

  private async course01Students(): Promise<number> {
    const emails = await this.courseDb
      .getDb()
      .collection('course_registrations')
      .distinct('emailNormalized', {
        status: 'confirmed',
        // A sandbox payment is a test, not a student.
        environment: { $ne: 'sandbox' },
      });

    return emails.length;
  }

  /* -------------------------------------------------------- teachers */

  async teachers() {
    const teachers = await this.db
      .users()
      .find(
        { role: 'teacher', status: 'active' },
        {
          projection: {
            fullName: 1,
            emailNormalized: 1,
            teamMemberId: 1,
            avatarV: 1,
            photoUrl: 1,
          },
        },
      )
      .sort({ fullName: 1 })
      .toArray();

    return teachers.map((teacher) => ({
      id: teacher._id.toHexString(),
      name: teacher.fullName,
      email: teacher.emailNormalized,
      // Set when the account was made from a member of the main website.
      teamMemberId: teacher.teamMemberId ?? null,
      photo: teacher.avatarV
        ? `${WORKSHOP_ORIGIN}/api/class/site/teachers/${teacher._id.toHexString()}/photo`
        : (teacher.photoUrl ?? null),
    }));
  }

  async photo(id: string): Promise<{ mime: string; bytes: Buffer }> {
    if (!/^[a-f0-9]{24}$/i.test(id)) throw new NotFoundException();

    const _id = new ObjectId(id);

    // Students' and other people's pictures stay inside the LMS.
    const teacher = await this.db
      .users()
      .findOne(
        { _id, role: 'teacher', status: 'active' },
        { projection: { avatarV: 1 } },
      );
    const picture = teacher?.avatarV
      ? await this.db.avatars().findOne({ userId: _id })
      : null;

    if (!picture) throw new NotFoundException();

    return { mime: picture.mime, bytes: Buffer.from((picture.data as any).buffer ?? picture.data) };
  }
}
