// backend/src/class/services/class-batch-management.service.ts
//
// LMS "Batch Management": settings, coupons and participants of the public
// course batches (Research Foundation Course Batch-01, Batch-02) and of
// Workshop-02 (Undergraduate Study in the USA).
// Every batch keeps its own module and data; this service only picks the
// right one and logs who changed what. Nothing of the batch modules changes.

import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Collection, ObjectId } from 'mongodb';

import { Batch01AdminService } from '../../course/batch-01/services/batch-01-admin.service';
import { Batch01CouponService } from '../../course/batch-01/services/batch-01-coupon.service';
import { Batch01SettingsService } from '../../course/batch-01/services/batch-01-settings.service';
import { Batch02AdminService } from '../../course/batch-02/services/batch-02-admin.service';
import { Batch02CouponService } from '../../course/batch-02/services/batch-02-coupon.service';
import { Batch02SettingsService } from '../../course/batch-02/services/batch-02-settings.service';
import { UsaUndergradAdminService } from '../../course/usa-undergrad/services/usa-undergrad-admin.service';
import { UsaUndergradCouponService } from '../../course/usa-undergrad/services/usa-undergrad-coupon.service';
import { UsaUndergradSettingsService } from '../../course/usa-undergrad/services/usa-undergrad-settings.service';
import { ClassDatabaseService } from '../database/class-database.service';
import { BatchCouponDto, BatchSettingsDto } from '../dto/class-batch-management.dto';
import { ClassSessionUser } from '../types/class.types';
import { ClassAuditService } from './class-audit.service';
import { ClassProgramsService } from './class-programs.service';

// Courses and their batches, oldest first. The last batch of the last course
// is selected by default on the page. Add a new batch here when its module exists.
export const MANAGED_COURSES = [
  {
    key: 'research-foundation-course-2026',
    title: 'Research Foundation Course-2026',
    batches: [
      {
        key: 'batch-01',
        name: 'Batch-01',
        pageUrl: '/research-foundation-course-2026',
        registerUrl: '/research-foundation-course-2026/register',
        supportsOpeningDate: false,
      },
      {
        key: 'batch-02',
        name: 'Batch-02',
        pageUrl: '/research-foundation-course-2026/batch-02',
        registerUrl: '/research-foundation-course-2026/batch-02/register',
        supportsOpeningDate: true,
      },
    ],
  },
  {
    key: 'undergraduate-study-usa',
    title: 'Undergraduate Study in the USA (Workshop)',
    batches: [
      {
        key: 'workshop-02',
        name: 'Workshop-02',
        pageUrl: '/undergraduate-study-usa',
        registerUrl: '/undergraduate-study-usa/register',
        supportsOpeningDate: true,
      },
    ],
  },
] as const;

type BatchKey = 'batch-01' | 'batch-02' | 'workshop-02';

interface BatchHandlers {
  label: string;
  // See class-programs.config.ts.
  programKey: string;
  settings: Batch01SettingsService | Batch02SettingsService | UsaUndergradSettingsService;
  coupons: Batch01CouponService | Batch02CouponService | UsaUndergradCouponService;
  admin: Batch01AdminService | Batch02AdminService | UsaUndergradAdminService;
  registrations: () => Collection<any>;
}

@Injectable()
export class ClassBatchManagementService {
  private readonly logger = new Logger(ClassBatchManagementService.name);
  private readonly handlers: Record<BatchKey, BatchHandlers>;

  constructor(
    private readonly audit: ClassAuditService,
    private readonly db: ClassDatabaseService,
    private readonly programs: ClassProgramsService,
    batch01Settings: Batch01SettingsService,
    batch01Coupons: Batch01CouponService,
    batch01Admin: Batch01AdminService,
    batch02Settings: Batch02SettingsService,
    batch02Coupons: Batch02CouponService,
    batch02Admin: Batch02AdminService,
    usaUndergradSettings: UsaUndergradSettingsService,
    usaUndergradCoupons: UsaUndergradCouponService,
    usaUndergradAdmin: UsaUndergradAdminService,
  ) {
    this.handlers = {
      'batch-01': {
        label: 'RFC-2026 Batch-01',
        programKey: 'rfc-2026',
        settings: batch01Settings,
        coupons: batch01Coupons,
        admin: batch01Admin,
        registrations: () => this.db.batchRegistrations(),
      },
      'batch-02': {
        label: 'RFC-2026 Batch-02',
        programKey: 'rfc-2026-b02',
        settings: batch02Settings,
        coupons: batch02Coupons,
        admin: batch02Admin,
        registrations: () => this.db.batch02Registrations(),
      },
      'workshop-02': {
        label: 'Workshop-02 (USA)',
        programKey: 'workshop-02',
        settings: usaUndergradSettings,
        coupons: usaUndergradCoupons,
        admin: usaUndergradAdmin,
        registrations: () => this.db.usaUndergradRegistrations(),
      },
    };
  }

  options() {
    // Batch-01 is selected first; other batches are picked by hand.
    const course = MANAGED_COURSES[0];
    const batch = course.batches[0];

    return {
      courses: MANAGED_COURSES,
      default: { course: course.key, batch: batch.key },
    };
  }

  private of(batch: string): BatchHandlers {
    const handler = (this.handlers as Record<string, BatchHandlers>)[batch];

    if (!handler) throw new NotFoundException('Batch not found');

    return handler;
  }

  private log(
    user: ClassSessionUser,
    batch: string,
    action: string,
    ip: string,
    target?: { id?: string; label?: string },
    meta?: Record<string, unknown>,
  ) {
    return this.audit.record({
      action: `batch.${action}`,
      ...this.audit.actor(user),
      targetType: 'course-batch',
      targetId: target?.id ?? batch,
      targetLabel: target?.label ?? this.of(batch).label,
      meta: { batch, ...(meta ?? {}) },
      ip,
    });
  }

  /* ------------------------------------------------------------ settings */

  settings(batch: string) {
    return this.of(batch).settings.getPublicSettings();
  }

  async updateSettings(user: ClassSessionUser, batch: string, dto: BatchSettingsDto, ip: string) {
    const handler = this.of(batch);
    const input: BatchSettingsDto = { ...dto };

    // Batch-01 has no opening date.
    if (batch === 'batch-01') delete input.registrationOpensAt;

    const result = await handler.settings.updateSettings(input as any);

    await this.log(user, batch, 'settings.updated', ip, undefined, { fields: Object.keys(input) });

    return result;
  }

  /* ------------------------------------------------------------- coupons */

  coupons(batch: string) {
    return this.of(batch).coupons.listCoupons();
  }

  async createCoupon(user: ClassSessionUser, batch: string, dto: BatchCouponDto, ip: string) {
    const result = await this.of(batch).coupons.createCoupon(dto as any);

    await this.log(user, batch, 'coupon.created', ip, undefined, { code: dto.code, type: dto.type, value: dto.value });

    return result;
  }

  async setCouponStatus(user: ClassSessionUser, batch: string, code: string, active: boolean, ip: string) {
    const result = await this.of(batch).coupons.setCouponStatus(code, active);

    await this.log(user, batch, active ? 'coupon.activated' : 'coupon.deactivated', ip, undefined, { code });

    return result;
  }

  /* -------------------------------------------------------- participants */

  participants(
    batch: string,
    query: { page?: number; limit?: number; search?: string; status?: string },
  ) {
    return this.of(batch).admin.getParticipantRecords({
      page: Number(query.page) || 1,
      limit: Number(query.limit) || 20,
      search: query.search,
      status: query.status,
    });
  }

  stats(batch: string) {
    return this.of(batch).admin.getStats();
  }

  participant(batch: string, id: string) {
    return this.of(batch).admin.getParticipant(id);
  }

  async receipt(user: ClassSessionUser, batch: string, id: string, ip: string) {
    const file = await this.of(batch).admin.generateReceipt(id);

    await this.log(user, batch, 'participant.receipt', ip, { id });

    return file;
  }

  async confirm(user: ClassSessionUser, batch: string, id: string, ip: string) {
    const result = await this.of(batch).admin.confirmEnrollment(id, `lms:${user.id}`);

    await this.log(user, batch, 'participant.confirmed', ip, { id });

    return result;
  }

  async reminder(user: ClassSessionUser, batch: string, id: string, ip: string) {
    const result = await this.of(batch).admin.sendReminder(id);

    await this.log(user, batch, 'participant.reminder', ip, { id });

    return result;
  }

  async remove(user: ClassSessionUser, batch: string, id: string, ip: string) {
    const handler = this.of(batch);
    const registrations = handler.registrations();

    // An email can register only once per batch.
    const person = ObjectId.isValid(id)
      ? await registrations.findOne({ _id: new ObjectId(id) }, { projection: { email: 1 } })
      : null;

    const result = await handler.admin.deleteParticipant(id, `lms:${user.id}`);

    // The registration is gone: the LMS enrollment of this batch goes too.
    let enrollmentRemoved = true;
    let left = 0;

    try {
      left = await this.programs.registrationDeleted(
        handler.programKey,
        String(person?.email ?? ''),
      );
    } catch (error) {
      enrollmentRemoved = false;
      this.logger.error(
        `Registration ${id} deleted, but the enrollment was not removed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    await this.log(user, batch, 'participant.deleted', ip, { id }, {
      enrollmentsRemoved: left,
      ...(enrollmentRemoved ? {} : { enrollmentError: true }),
    });

    return { ...result, enrollmentRemoved };
  }

  async resend(
    user: ClassSessionUser,
    batch: string,
    id: string,
    what: 'payment-email' | 'enrollment-email' | 'sms',
    ip: string,
  ) {
    const admin = this.of(batch).admin;

    const result =
      what === 'payment-email'
        ? await admin.resendPaymentEmail(id)
        : what === 'enrollment-email'
          ? await admin.resendEnrollmentEmail(id)
          : await admin.resendSms(id);

    await this.log(user, batch, `participant.resend-${what}`, ip, { id });

    return result;
  }
}
