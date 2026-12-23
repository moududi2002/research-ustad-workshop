// backend/src/class/services/class-payments.service.ts
//
// Payments inside the LMS. It only READS the course registrations (Batch-01,
// Batch-02 …), which the existing PayStation flows already write, so there is
// one source of truth for money. Each batch is shown on its own (?batch=,
// Batch-01 by default). Confirming, reminders and deleting a registration stay
// in the batch admin pages.
//
// Admin (payments.manage): income summary, payment list, CSV, receipt PDF.
// Student: their own payment and receipt.

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Collection, ObjectId } from 'mongodb';

import { PaymentReceiptsService } from '../../payment-receipts/payment-receipts.service';
import {
  BATCH_01_COURSE_ID,
  BATCH_01_DEFAULTS,
} from '../../course/batch-01/config/batch-01.defaults';
import {
  BATCH_02_COURSE_ID,
  BATCH_02_DEFAULTS,
} from '../../course/batch-02/config/batch-02.defaults';
import {
  USA_UNDERGRAD_COURSE_ID,
  USA_UNDERGRAD_DEFAULTS,
} from '../../course/usa-undergrad/config/usa-undergrad.defaults';
import { ClassDatabaseService } from '../database/class-database.service';
import {
  PaymentEnvironment,
  PaymentRow,
  PaymentStatus,
} from '../types/class-payment.types';
import { ClassSessionUser } from '../types/class.types';
import { escapeRegex } from '../utils/class-helpers';
import { ClassAuditService } from './class-audit.service';
import { dhakaDate } from './class-certificates.service';
import { lastMonths } from './class-reports.service';
import { avatarOf } from '../utils/class-profile-helpers';

const RECEIVED: PaymentStatus[] = ['paid', 'confirmed'];
const STATUS_FILTERS = ['all', 'received', 'paid', 'confirmed', 'awaiting', 'draft'] as const;
const EXPORT_LIMIT = 5000;

export type EnvFilter = PaymentEnvironment | 'all';

export interface PaymentQuery {
  batch?: string;
  status?: string;
  env?: string;
  lms?: string;
  search?: string;
  page?: number;
  limit?: number;
}

const money = (value: unknown) => {
  const n = Number(value);

  return Number.isFinite(n) ? n : 0;
};

// The batches whose payments the LMS shows. The first one is the default.
// link: how a registration finds its LMS account — Batch-01 accounts carry
// users.batchRegistrationId; later batches are matched by email.
export const PAYMENT_BATCHES = [
  { key: 'batch-01', courseName: BATCH_01_DEFAULTS.courseName, batchName: BATCH_01_DEFAULTS.batchName },
  { key: 'batch-02', courseName: BATCH_02_DEFAULTS.courseName, batchName: BATCH_02_DEFAULTS.batchName },
  { key: 'workshop-02', courseName: USA_UNDERGRAD_DEFAULTS.courseName, batchName: USA_UNDERGRAD_DEFAULTS.batchName },
] as const;

interface PaymentSource {
  key: string;
  courseId: string;
  defaults: { courseName: string; batchName: string; currency: string };
  link: 'registration' | 'email';
  collection: () => Collection<any>;
}

@Injectable()
export class ClassPaymentsService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly receipts: PaymentReceiptsService,
  ) {}

  /* ---------------------------------------------------------- helpers */

  private sources(): PaymentSource[] {
    return [
      {
        key: 'batch-01',
        courseId: BATCH_01_COURSE_ID,
        defaults: BATCH_01_DEFAULTS,
        link: 'registration',
        collection: () => this.db.batchRegistrations(),
      },
      {
        key: 'batch-02',
        courseId: BATCH_02_COURSE_ID,
        defaults: BATCH_02_DEFAULTS,
        link: 'email',
        collection: () => this.db.batch02Registrations(),
      },
      {
        key: 'workshop-02',
        courseId: USA_UNDERGRAD_COURSE_ID,
        defaults: USA_UNDERGRAD_DEFAULTS,
        link: 'email',
        collection: () => this.db.usaUndergradRegistrations(),
      },
    ];
  }

  private source(batch?: string): PaymentSource {
    const key = batch || 'batch-01';
    const found = this.sources().find((s) => s.key === key);

    if (!found) throw new BadRequestException('Invalid batch');

    return found;
  }

  private env(value?: string): EnvFilter {
    // Test (sandbox) payments are never counted as income unless asked for.
    if (value === 'sandbox' || value === 'all') return value;

    return 'live';
  }

  private envFilter(env: EnvFilter): Record<string, any> {
    if (env === 'all') return {};

    // Older records have no environment field: they are live payments.
    return env === 'sandbox' ? { environment: 'sandbox' } : { environment: { $ne: 'sandbox' } };
  }

  private toRow(r: any): PaymentRow {
    const amount = money(r.amount);

    return {
      id: r._id.toHexString(),
      registrationId: r.registrationId,
      fullName: r.fullName,
      email: r.email,
      status: r.status,
      environment: r.environment === 'sandbox' ? 'sandbox' : 'live',
      amount,
      originalAmount: money(r.originalAmount ?? r.amount),
      discountAmount: money(r.discountAmount),
      couponCode: r.couponCode || null,
      pricingType: r.pricingType ?? null,
      paymentMethod: r.paymentMethod || null,
      transactionId: r.transactionId || null,
      invoiceNumber: r.invoiceNumber || null,
      paidAt: r.paidAt ?? null,
      confirmedAt: r.confirmedAt ?? null,
      createdAt: r.createdAt ?? null,
    };
  }

  // Registrations that already have an LMS account: registration _id -> user.
  // Without `regs`: every registration of the batch.
  private async accounts(src: PaymentSource, regs?: any[]) {
    const map = new Map<string, any>();

    if (src.link === 'registration') {
      const filter: Record<string, any> = { role: 'student' };

      filter.batchRegistrationId = regs ? { $in: regs.map((r) => r._id) } : { $exists: true };

      const users = await this.db.users().find(filter).toArray();

      for (const user of users) {
        if (user.batchRegistrationId) map.set(user.batchRegistrationId.toHexString(), user);
      }

      return map;
    }

    const rows =
      regs ??
      (await src
        .collection()
        .find({ courseId: src.courseId }, { projection: { _id: 1, email: 1 } })
        .toArray());
    const emailOf = (r: any) => String(r.email ?? '').trim().toLowerCase();
    const emails = [...new Set(rows.map(emailOf).filter(Boolean))];

    if (!emails.length) return map;

    const users = await this.db
      .users()
      .find({ role: 'student', emailNormalized: { $in: emails } })
      .toArray();
    const byEmail = new Map(users.map((u) => [String(u.emailNormalized), u]));

    for (const r of rows) {
      const user = byEmail.get(emailOf(r));

      if (user) map.set(r._id.toHexString(), user);
    }

    return map;
  }

  /* --------------------------------------------------------- overview */

  async overview(envInput?: string, batch?: string) {
    const env = this.env(envInput);
    const src = this.source(batch);

    const all = await src
      .collection()
      .find({ courseId: src.courseId, ...this.envFilter(env) })
      .toArray();

    const received = all.filter((r: any) => RECEIVED.includes(r.status));
    const count = (status: string[]) => all.filter((r: any) => status.includes(r.status)).length;

    const collected = received.reduce((sum: number, r: any) => sum + money(r.amount), 0);
    const discount = received.reduce((sum: number, r: any) => sum + money(r.discountAmount), 0);

    // By method.
    const methods = new Map<string, { count: number; amount: number }>();

    for (const r of received) {
      const key = String(r.paymentMethod || 'Unknown');
      const cur = methods.get(key) ?? { count: 0, amount: 0 };

      cur.count += 1;
      cur.amount += money(r.amount);
      methods.set(key, cur);
    }

    // By month (Bangladesh time), last 6 months.
    const months = lastMonths(6);
    const byMonth = new Map(months.map((m) => [m, { month: m, amount: 0, count: 0 }]));

    for (const r of received) {
      if (!(r.paidAt instanceof Date)) continue;

      const slot = byMonth.get(dhakaDate(r.paidAt).slice(0, 7));

      if (slot) {
        slot.amount += money(r.amount);
        slot.count += 1;
      }
    }

    // Coupons.
    const coupons = new Map<string, { count: number; discount: number }>();

    for (const r of received) {
      if (!r.couponCode) continue;

      const cur = coupons.get(r.couponCode) ?? { count: 0, discount: 0 };

      cur.count += 1;
      cur.discount += money(r.discountAmount);
      coupons.set(r.couponCode, cur);
    }

    // LMS accounts of confirmed students.
    const confirmed = all.filter((r: any) => r.status === 'confirmed');
    const accounts = confirmed.length ? await this.accounts(src, confirmed) : new Map();
    const withAccount = confirmed.filter((r: any) => accounts.has(r._id.toHexString())).length;

    return {
      env,
      batch: src.key,
      batchName: src.defaults.batchName,
      generatedAt: new Date(),
      currency: src.defaults.currency,
      collected,
      discount,
      average: received.length ? Math.round(collected / received.length) : 0,
      counts: {
        registrations: all.length,
        received: received.length,
        confirmed: confirmed.length,
        // Paid, but the enrollment is not confirmed yet: needs an admin.
        needsConfirmation: count(['paid']),
        awaiting: count(['pending', 'initiating']),
        draft: count(['draft']),
      },
      pricing: {
        earlyBird: received.filter((r: any) => r.pricingType === 'early_bird').length,
        regular: received.filter((r: any) => r.pricingType === 'regular').length,
        withCoupon: received.filter((r: any) => r.couponCode).length,
      },
      lms: { withAccount, withoutAccount: confirmed.length - withAccount },
      byMethod: [...methods.entries()]
        .map(([method, v]) => ({ method, ...v }))
        .sort((a, b) => b.amount - a.amount),
      byMonth: [...byMonth.values()],
      topCoupons: [...coupons.entries()]
        .map(([code, v]) => ({ code, ...v }))
        .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
        .slice(0, 5),
    };
  }

  /* ------------------------------------------------------------- list */

  private async buildFilter(src: PaymentSource, query: PaymentQuery) {
    const status = String(query.status || 'received');

    if (!(STATUS_FILTERS as readonly string[]).includes(status)) {
      throw new BadRequestException('Invalid status');
    }

    const filter: Record<string, any> = {
      courseId: src.courseId,
      ...this.envFilter(this.env(query.env)),
    };

    if (status === 'received') filter.status = { $in: RECEIVED };
    else if (status === 'awaiting') filter.status = { $in: ['pending', 'initiating'] };
    else if (status !== 'all') filter.status = status;

    const lms = String(query.lms || '');

    if (lms === 'none' || lms === 'linked') {
      const linked = [...(await this.accounts(src)).keys()].map((id) => new ObjectId(id));

      if (lms === 'linked') {
        filter._id = { $in: linked };
      } else {
        // Confirmed students who still have no LMS account.
        filter._id = { $nin: linked };
        filter.status = 'confirmed';
      }
    } else if (lms) {
      throw new BadRequestException('Invalid LMS filter');
    }

    const search = String(query.search ?? '').trim().slice(0, 80);

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');

      filter.$or = [
        { fullName: pattern },
        { email: pattern },
        { registrationId: pattern },
        { transactionId: pattern },
        { invoiceNumber: pattern },
      ];
    }

    return filter;
  }

  private async withLms(src: PaymentSource, rows: any[]) {
    const accounts = await this.accounts(src, rows);
    const users = [...accounts.values()];

    const enrollments = users.length
      ? await this.db
          .enrollments()
          .find({
            userId: { $in: users.map((u) => u._id) },
            status: { $in: ['active', 'completed'] },
          })
          .toArray()
      : [];

    const batches = enrollments.length
      ? await this.db
          .batches()
          .find({ _id: { $in: enrollments.map((e) => e.batchId) } })
          .toArray()
      : [];

    const code = new Map(batches.map((b) => [b._id.toHexString(), b.code]));

    return rows.map((r) => {
      const user = accounts.get(r._id.toHexString());
      const mine = user
        ? enrollments
            .filter((e) => e.userId.equals(user._id))
            .map((e) => code.get(e.batchId.toHexString()) ?? '')
            .filter(Boolean)
        : [];

      return {
        ...this.toRow(r),
        canReceipt: r.status === 'confirmed',
        lms: {
          account: Boolean(user),
          disabled: user?.status === 'disabled',
          batches: mine,
          // The account and its picture (no account = initials only).
          userId: user ? user._id.toHexString() : null,
          avatar: user ? avatarOf(user) : null,
        },
      };
    });
  }

  async list(query: PaymentQuery) {
    const page = Math.max(1, Math.floor(Number(query.page)) || 1);
    const limit = Math.min(100, Math.max(1, Math.floor(Number(query.limit)) || 20));
    const src = this.source(query.batch);
    const filter = await this.buildFilter(src, query);

    const [total, rows] = await Promise.all([
      src.collection().countDocuments(filter),
      src
        .collection()
        .find(filter)
        .sort({ paidAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
    ]);

    return { page, pageSize: limit, total, rows: await this.withLms(src, rows) };
  }

  // Confirmed (live) students who never created an LMS account, for the
  // "create your account" message in Mail & SMS (Batch-01 unless asked).
  async withoutAccount(batch?: string) {
    const src = this.source(batch);
    const filter = await this.buildFilter(src, { status: 'received', lms: 'none' });

    return src
      .collection()
      .find(filter)
      .sort({ fullName: 1 })
      .limit(EXPORT_LIMIT)
      .toArray();
  }

  // Every row of the current filter, for the CSV (it is an audit event).
  async exportRows(user: ClassSessionUser, query: PaymentQuery, ip: string) {
    const src = this.source(query.batch);
    const filter = await this.buildFilter(src, query);

    const rows = await src
      .collection()
      .find(filter)
      .sort({ paidAt: -1, createdAt: -1 })
      .limit(EXPORT_LIMIT + 1)
      .toArray();

    const truncated = rows.length > EXPORT_LIMIT;
    const data = await this.withLms(src, rows.slice(0, EXPORT_LIMIT));

    await this.audit.record({
      action: 'payment.exported',
      ...this.audit.actor(user),
      targetType: 'payments',
      targetLabel: `${data.length} rows`,
      meta: { batch: src.key, status: query.status ?? 'received', env: this.env(query.env), truncated },
      ip,
    });

    return { truncated, rows: data };
  }

  /* ---------------------------------------------------------- receipt */

  private async receiptFor(src: PaymentSource, registration: any) {
    if (registration.status !== 'confirmed') {
      throw new ConflictException('Payment receipt is available after enrollment confirmation');
    }

    const buffer = await this.receipts.generatePdf({
      ...registration,
      courseName: src.defaults.courseName,
      batchName: src.defaults.batchName,
    } as any);

    return {
      buffer,
      filename: `Research-Ustad-Receipt-${registration.registrationId}.pdf`,
    };
  }

  private async findRegistration(src: PaymentSource, id: string) {
    if (!ObjectId.isValid(id)) throw new NotFoundException('Payment not found');

    const registration = await src
      .collection()
      .findOne({ _id: new ObjectId(id), courseId: src.courseId });

    if (!registration) throw new NotFoundException('Payment not found');

    return registration;
  }

  async adminReceipt(user: ClassSessionUser, id: string, ip: string, batch?: string) {
    const src = this.source(batch);
    const registration = await this.findRegistration(src, id);
    const file = await this.receiptFor(src, registration);

    await this.audit.record({
      action: 'payment.receipt',
      ...this.audit.actor(user),
      targetType: 'payment',
      targetId: id,
      targetLabel: `${registration.fullName} (${registration.registrationId})`,
      ip,
    });

    return file;
  }

  /* ---------------------------------------------------------- student */

  // The student's own registrations: Batch-01 by the linked registration,
  // later batches by the account's email (paid or confirmed, live only).
  private async ownRegistrations(user: ClassSessionUser): Promise<{ src: PaymentSource; r: any }[]> {
    const account = await this.db.users().findOne({ _id: new ObjectId(user.id) });

    if (!account) return [];

    const out: { src: PaymentSource; r: any }[] = [];

    for (const src of this.sources()) {
      if (src.link === 'registration') {
        if (!account.batchRegistrationId) continue;

        const r = await src.collection().findOne({ _id: account.batchRegistrationId });

        if (r) out.push({ src, r });
        continue;
      }

      const email = String(account.emailNormalized ?? '').trim();

      if (!email) continue;

      const rows = await src
        .collection()
        .find({
          courseId: src.courseId,
          email: new RegExp(`^${escapeRegex(email)}$`, 'i'),
          status: { $in: RECEIVED },
          environment: { $ne: 'sandbox' },
        })
        .sort({ paidAt: -1 })
        .toArray();

      for (const r of rows) out.push({ src, r });
    }

    return out;
  }

  async mine(user: ClassSessionUser) {
    const own = await this.ownRegistrations(user);

    return {
      rows: own.map(({ src, r }) => {
        const row = this.toRow(r);

        return {
          id: row.id,
          registrationId: row.registrationId,
          courseName: src.defaults.courseName,
          batchName: src.defaults.batchName,
          status: row.status,
          currency: src.defaults.currency,
          amount: row.amount,
          originalAmount: row.originalAmount,
          discountAmount: row.discountAmount,
          couponCode: row.couponCode,
          pricingType: row.pricingType,
          paymentMethod: row.paymentMethod,
          transactionId: row.transactionId,
          invoiceNumber: row.invoiceNumber,
          paidAt: row.paidAt,
          confirmedAt: row.confirmedAt,
          canReceipt: row.status === 'confirmed',
        };
      }),
    };
  }

  async mineReceipt(user: ClassSessionUser, id: string) {
    const own = (await this.ownRegistrations(user)).find(({ r }) => r._id.toHexString() === id);

    // Someone else's payment looks the same as "no such payment".
    if (!own) throw new NotFoundException('Payment not found');

    return this.receiptFor(own.src, own.r);
  }
}
