// backend/src/class/services/class-program-sources.service.ts
//
// Reads the people registered for each program from where the site already
// stores them. Nothing is written here.
//
//   workshop-01  MySQL  registrations            (everyone who registered)
//   rfc-2026     Mongo  batch_01_registrations   (confirmed, live payments)
//   rfc-2026-b02 Mongo  batch_02_registrations   (confirmed, live payments)
//   workshop-02  Mongo  usa_undergrad_registrations (confirmed, live payments)

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BATCH_01_COURSE_ID } from '../../course/batch-01/config/batch-01.defaults';
import { BATCH_02_COURSE_ID } from '../../course/batch-02/config/batch-02.defaults';
import { USA_UNDERGRAD_COURSE_ID } from '../../course/usa-undergrad/config/usa-undergrad.defaults';
import { Registration } from '../../registrations/registration.entity';
import { ClassDatabaseService } from '../database/class-database.service';

export interface ProgramMember {
  programKey: string;
  // The ID that registration got (RU-WS01-0001 / RU-RFC01-0001).
  registrationId: string;
  email: string;
  emailNormalized: string;
  fullName: string;
  phone?: string;
  university?: string;
  department?: string;
  academicStatus?: string;
  at: Date;
  // Batch-01 only: the registration _id (hex).
  refId?: string;
}

const text = (value: unknown): string | undefined => {
  const v = typeof value === 'string' ? value.trim() : '';
  return v ? v : undefined;
};

const asDate = (...values: unknown[]): Date => {
  for (const v of values) {
    const d = v instanceof Date ? v : v ? new Date(v as any) : undefined;
    if (d && !Number.isNaN(d.getTime())) return d;
  }
  return new Date(0);
};

@Injectable()
export class ClassProgramSourcesService {
  constructor(
    private readonly db: ClassDatabaseService,
    @InjectRepository(Registration)
    private readonly workshopRepo: Repository<Registration>,
  ) {}

  async members(): Promise<ProgramMember[]> {
    const [workshop, course, batch02, usaUndergrad] = await Promise.all([
      this.workshopMembers(),
      this.courseMembers(),
      this.batch02Members(),
      this.usaUndergradMembers(),
    ]);

    return [...workshop, ...course, ...batch02, ...usaUndergrad];
  }

  private async workshopMembers(): Promise<ProgramMember[]> {
    const rows = await this.workshopRepo.find();

    return rows
      .filter((row) => text(row.email) && text(row.registrationId))
      .map((row) => ({
        programKey: 'workshop-01',
        registrationId: String(row.registrationId).trim().toUpperCase(),
        email: String(row.email).trim(),
        emailNormalized: String(row.email).trim().toLowerCase(),
        fullName: text(row.fullName) ?? String(row.email),
        phone: text(row.whatsapp),
        university: text(row.universityName),
        department: text(row.department),
        academicStatus: text(row.academicStatus),
        at: asDate((row as any).createdAt),
      }));
  }

  private async courseMembers(): Promise<ProgramMember[]> {
    const rows = await this.db
      .batchRegistrations()
      .find({
        courseId: BATCH_01_COURSE_ID,
        status: 'confirmed',
        // A sandbox payment is a test, not a student.
        environment: { $ne: 'sandbox' },
      })
      .toArray();

    return rows
      .filter((row: any) => text(row.email) && text(row.registrationId))
      .map((row: any) => ({
        programKey: 'rfc-2026',
        registrationId: String(row.registrationId).trim().toUpperCase(),
        email: String(row.email).trim(),
        emailNormalized: String(row.email).trim().toLowerCase(),
        fullName: text(row.fullName) ?? String(row.email),
        phone: text(row.whatsapp),
        university: text(row.universityName),
        department: text(row.department),
        academicStatus: text(row.academicStatus),
        at: asDate(row.confirmedAt, row.paidAt, row.createdAt),
        refId: row._id ? String(row._id) : undefined,
      }));
  }

  // Batch-02: same shape as Batch-01, its own collection and program key.
  private async batch02Members(): Promise<ProgramMember[]> {
    const rows = await this.db
      .batch02Registrations()
      .find({
        courseId: BATCH_02_COURSE_ID,
        status: 'confirmed',
        // A sandbox payment is a test, not a student.
        environment: { $ne: 'sandbox' },
      })
      .toArray();

    return rows
      .filter((row: any) => text(row.email) && text(row.registrationId))
      .map((row: any) => ({
        programKey: 'rfc-2026-b02',
        registrationId: String(row.registrationId).trim().toUpperCase(),
        email: String(row.email).trim(),
        emailNormalized: String(row.email).trim().toLowerCase(),
        fullName: text(row.fullName) ?? String(row.email),
        phone: text(row.whatsapp),
        university: text(row.universityName),
        department: text(row.department),
        academicStatus: text(row.academicStatus),
        at: asDate(row.confirmedAt, row.paidAt, row.createdAt),
      }));
  }

  // Workshop-02 (USA): the department field holds the study group.
  private async usaUndergradMembers(): Promise<ProgramMember[]> {
    const rows = await this.db
      .usaUndergradRegistrations()
      .find({
        courseId: USA_UNDERGRAD_COURSE_ID,
        status: 'confirmed',
        // A sandbox payment is a test, not a student.
        environment: { $ne: 'sandbox' },
      })
      .toArray();

    return rows
      .filter((row: any) => text(row.email) && text(row.registrationId))
      .map((row: any) => ({
        programKey: 'workshop-02',
        registrationId: String(row.registrationId).trim().toUpperCase(),
        email: String(row.email).trim(),
        emailNormalized: String(row.email).trim().toLowerCase(),
        fullName: text(row.fullName) ?? String(row.email),
        phone: text(row.whatsapp),
        university: text(row.universityName),
        department: text(row.department),
        academicStatus: text(row.academicStatus),
        at: asDate(row.confirmedAt, row.paidAt, row.createdAt),
      }));
  }
}
