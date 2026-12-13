// backend/src/class/services/class-finance.service.ts
//
// Investment & Earning: records entered by hand, their invoices, and the
// report (how much went in, how much came back, the balance, what renews
// soon). Admins need finance.view to read and finance.manage to change.

import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { CreateFinanceEntryDto, UpdateFinanceEntryDto } from '../dto/class-finance.dto';
import type { ClassFinanceEntry, FinanceKind } from '../types/class-finance.types';
import type { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import { FINANCE_FILE_SCOPE } from '../utils/class-file-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassFilesService } from './class-files.service';

const DAY = 24 * 60 * 60 * 1000;

// Dates are calendar days stored as midnight UTC (like batch dates).
const dhakaMonth = (d: Date) => d.toISOString().slice(0, 7);
const dhakaYear = (d: Date) => d.getUTCFullYear();
const round2 = (n: number) => Math.round(n * 100) / 100;
const clean = (v?: string | null) => (typeof v === 'string' ? v.trim() : '');
const dateOrNull = (v?: string | null) => {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new BadRequestException('Invalid date.');
  return d;
};

// The first records, from the "Cost_Research UStad" sheet (Investment tab).
// Added once, only while there are no records yet.
const SEED_KEY = 'finance_seed_v1';
const d6 = (day: string) => new Date(`${day}T00:00:00Z`);
const SEED: Array<Omit<ClassFinanceEntry, '_id' | 'createdBy' | 'createdAt' | 'updatedAt' | 'attachmentIds'>> = [
  { kind: 'investment', title: 'Microphone', category: 'Video Recording', date: d6('2024-05-18'), amountBdt: 1805, note: 'Subscription: no limit.' },
  { kind: 'investment', title: 'Domain', category: 'Website Development', date: d6('2024-12-18'), amountBdt: 0, amountUsd: 57.41, nextPaymentDate: d6('2025-12-18'), validUntil: d6('2025-12-18'), note: 'Sheet amount: "free".' },
  { kind: 'investment', title: 'Premium Web Hosting', category: 'Website Development', date: d6('2024-12-17'), amountBdt: 9272 },
  { kind: 'investment', title: 'Website Development fee', category: 'Website Development', date: d6('2025-07-17'), amountBdt: 25000 },
  { kind: 'investment', title: 'Payment (details not added)', date: d6('2025-08-25'), amountBdt: 10000, note: 'Sheet row 5: product and purpose were empty.' },
  { kind: 'investment', title: 'VPS Hosting', category: 'Website Development', date: d6('2025-08-20'), amountBdt: 19245, amountUsd: 150.58, nextPaymentDate: d6('2027-08-20'), validUntil: d6('2027-08-20') },
  { kind: 'investment', title: 'Domain Renew', category: 'Website Development', date: d6('2025-12-18'), amountBdt: 2064, amountUsd: 16.17, nextPaymentDate: d6('2026-12-18'), validUntil: d6('2026-12-18') },
  { kind: 'investment', title: 'Cloudflare', date: d6('2025-08-25'), amountBdt: 903.65, amountUsd: 7.4 },
];

export interface FinanceListQuery {
  kind?: string;
  from?: string;
  to?: string;
  search?: string;
  category?: string;
}

@Injectable()
export class ClassFinanceService {
  private readonly logger = new Logger(ClassFinanceService.name);
  private seeding: Promise<void> | null = null;

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly files: ClassFilesService,
    private readonly audit: ClassAuditService,
  ) {}

  /* ------------------------------------------------------------ seed */

  private ensureSeed() {
    if (!this.seeding) {
      this.seeding = this.seed().catch((error) => {
        this.seeding = null;
        this.logger.warn(`Finance seed failed: ${error?.message ?? error}`);
      });
    }
    return this.seeding;
  }

  private async seed() {
    const counters = this.db.rawCollection('class_counters');
    if (await counters.findOne({ _id: SEED_KEY as any })) return;

    if ((await this.db.financeEntries().countDocuments({})) === 0) {
      const now = new Date();
      await this.db.financeEntries().insertMany(
        SEED.map((row) => ({
          ...row,
          _id: new ObjectId(),
          attachmentIds: [],
          createdBy: 'system',
          createdByName: 'Cost sheet import',
          createdAt: now,
          updatedAt: now,
        })),
      );
      this.logger.log(`Finance: ${SEED.length} records added from the cost sheet.`);
    }

    await counters.updateOne({ _id: SEED_KEY as any }, { $set: { at: new Date() } }, { upsert: true });
  }

  /* ----------------------------------------------------------- views */

  private async view(rows: ClassFinanceEntry[]) {
    const info = await this.files.infoMap(rows.flatMap((r) => r.attachmentIds ?? []));

    return rows.map((r) => ({
      id: r._id.toHexString(),
      kind: r.kind,
      title: r.title,
      category: r.category ?? '',
      date: r.date,
      amountBdt: r.amountBdt,
      amountUsd: r.amountUsd ?? null,
      grossBdt: r.grossBdt ?? null,
      feeBdt: r.grossBdt !== undefined && r.grossBdt !== null ? round2(r.grossBdt - r.amountBdt) : null,
      paidBy: r.paidBy ?? '',
      method: r.method ?? '',
      reference: r.reference ?? '',
      nextPaymentDate: r.nextPaymentDate ?? null,
      validUntil: r.validUntil ?? null,
      note: r.note ?? '',
      attachments: (r.attachmentIds ?? [])
        .map((id) => info.get(id.toHexString()))
        .filter(Boolean),
      createdByName: r.createdByName ?? '',
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
  }

  private rangeFilter(from?: string, to?: string) {
    const date: Record<string, Date> = {};
    const start = from ? dateOrNull(from) : null;
    const end = to ? dateOrNull(to) : null;
    if (start) date.$gte = start;
    if (end) date.$lte = end;
    return Object.keys(date).length ? { date } : {};
  }

  async list(query: FinanceListQuery) {
    await this.ensureSeed();

    const filter: Record<string, unknown> = { ...this.rangeFilter(query.from, query.to) };
    if (query.kind === 'investment' || query.kind === 'earning') filter.kind = query.kind;

    const category = clean(query.category);
    if (category) filter.category = category === '—' ? { $in: [null, ''] } : category;

    const search = clean(query.search).slice(0, 80);
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { category: rx }, { paidBy: rx }, { reference: rx }, { note: rx }, { method: rx }];
    }

    const rows = await this.db.financeEntries().find(filter).sort({ date: -1, createdAt: -1 }).limit(1000).toArray();

    const categories = await this.db
      .financeEntries()
      .distinct('category', query.kind === 'investment' || query.kind === 'earning' ? { kind: query.kind } : {});

    return {
      rows: await this.view(rows),
      totals: {
        count: rows.length,
        amountBdt: round2(rows.reduce((s, r) => s + (r.amountBdt || 0), 0)),
        amountUsd: round2(rows.reduce((s, r) => s + (r.amountUsd || 0), 0)),
        withoutInvoice: rows.filter((r) => !(r.attachmentIds ?? []).length).length,
      },
      categories: (categories as string[]).filter(Boolean).sort((a, b) => a.localeCompare(b)),
    };
  }

  /* ----------------------------------------------------------- write */

  private async attach(ids: string[], ref: ObjectId) {
    const unique = [...new Set(ids)];
    const out: ObjectId[] = [];

    for (const id of unique) {
      const file = await this.files.check(
        id,
        { purpose: 'finance_invoice', batchId: FINANCE_FILE_SCOPE },
        { type: 'finance', id: ref },
      );
      await this.files.bind(file._id, { type: 'finance', id: ref });
      out.push(file._id);
    }
    return out;
  }

  private fieldsOf(dto: UpdateFinanceEntryDto) {
    const set: Record<string, unknown> = {};
    const unset: Record<string, ''> = {};
    const text = (key: keyof UpdateFinanceEntryDto & string) => {
      if (dto[key] === undefined) return;
      const value = clean(dto[key] as string | null);
      if (value) set[key] = value;
      else unset[key] = '';
    };
    const num = (key: 'amountUsd' | 'grossBdt') => {
      if (dto[key] === undefined) return;
      if (dto[key] === null) unset[key] = '';
      else set[key] = round2(Number(dto[key]));
    };
    const day = (key: 'nextPaymentDate' | 'validUntil') => {
      if (dto[key] === undefined) return;
      const value = dateOrNull(dto[key]);
      if (value) set[key] = value;
      else unset[key] = '';
    };

    if (dto.title !== undefined) {
      const title = clean(dto.title);
      if (title.length < 2) throw new BadRequestException('Write a name (at least 2 letters).');
      set.title = title;
    }
    if (dto.date !== undefined) set.date = dateOrNull(dto.date);
    if (dto.amountBdt !== undefined) set.amountBdt = round2(Number(dto.amountBdt));

    text('category');
    text('paidBy');
    text('method');
    text('reference');
    text('note');
    num('amountUsd');
    num('grossBdt');
    day('nextPaymentDate');
    day('validUntil');

    return { set, unset };
  }

  async create(user: ClassSessionUser, dto: CreateFinanceEntryDto, ip: string) {
    await this.ensureSeed();

    const _id = new ObjectId();
    const { set } = this.fieldsOf(dto);
    const now = new Date();

    if (dto.kind === 'earning') {
      delete set.paidBy;
      delete set.nextPaymentDate;
      delete set.validUntil;
    } else {
      delete set.grossBdt;
    }

    if (set.grossBdt !== undefined && (set.grossBdt as number) < (set.amountBdt as number)) {
      throw new BadRequestException('The amount before fees cannot be less than the settled amount.');
    }

    const attachmentIds = await this.attach(dto.attachmentIds ?? [], _id);

    const doc = {
      _id,
      kind: dto.kind,
      ...set,
      attachmentIds,
      createdBy: user.id,
      createdByName: user.fullName,
      createdAt: now,
      updatedBy: user.id,
      updatedAt: now,
    } as ClassFinanceEntry;

    await this.db.financeEntries().insertOne(doc);

    await this.audit.record({
      action: `finance.${dto.kind}_added`,
      ...this.audit.actor(user),
      targetType: 'finance',
      targetId: _id.toHexString(),
      targetLabel: doc.title,
      meta: { amountBdt: doc.amountBdt },
      ip,
    });

    return (await this.view([doc]))[0];
  }

  private async find(id: string) {
    const doc = await this.db.financeEntries().findOne({ _id: toObjectId(id, 'Record') });
    if (!doc) throw new NotFoundException('Record not found');
    return doc;
  }

  async update(user: ClassSessionUser, id: string, dto: UpdateFinanceEntryDto, ip: string) {
    const doc = await this.find(id);
    const { set, unset } = this.fieldsOf(dto);

    if (doc.kind === 'earning') {
      delete set.paidBy;
      delete set.nextPaymentDate;
      delete set.validUntil;
    } else {
      delete set.grossBdt;
    }

    const amount = (set.amountBdt as number | undefined) ?? doc.amountBdt;
    const gross = 'grossBdt' in unset ? undefined : ((set.grossBdt as number | undefined) ?? doc.grossBdt);
    if (gross !== undefined && gross !== null && gross < amount) {
      throw new BadRequestException('The amount before fees cannot be less than the settled amount.');
    }

    let removed: ObjectId[] = [];
    if (dto.attachmentIds !== undefined) {
      const next = await this.attach(dto.attachmentIds, doc._id);
      removed = (doc.attachmentIds ?? []).filter((old) => !next.some((n) => n.equals(old)));
      set.attachmentIds = next;
    }

    set.updatedBy = user.id;
    set.updatedAt = new Date();

    await this.db
      .financeEntries()
      .updateOne({ _id: doc._id }, { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) });

    await this.files.discardMany(removed);

    await this.audit.record({
      action: `finance.${doc.kind}_updated`,
      ...this.audit.actor(user),
      targetType: 'finance',
      targetId: doc._id.toHexString(),
      targetLabel: (set.title as string) ?? doc.title,
      ip,
    });

    return (await this.view([(await this.find(id))!]))[0];
  }

  async remove(user: ClassSessionUser, id: string, ip: string) {
    const doc = await this.find(id);

    await this.db.financeEntries().deleteOne({ _id: doc._id });
    await this.files.discardMany(doc.attachmentIds ?? []);

    await this.audit.record({
      action: `finance.${doc.kind}_deleted`,
      ...this.audit.actor(user),
      targetType: 'finance',
      targetId: doc._id.toHexString(),
      targetLabel: doc.title,
      meta: { amountBdt: doc.amountBdt, date: doc.date },
      ip,
    });

    return { success: true };
  }

  /* ---------------------------------------------------------- report */

  async report(query: { from?: string; to?: string }) {
    await this.ensureSeed();

    const all = (await this.db.financeEntries().find({}).toArray()).sort(
      (a, b) => a.date.getTime() - b.date.getTime() || a.createdAt.getTime() - b.createdAt.getTime(),
    );
    const start = query.from ? dateOrNull(query.from) : null;
    const end = query.to ? dateOrNull(query.to) : null;
    const inRange = (r: ClassFinanceEntry) =>
      (!start || r.date.getTime() >= start.getTime()) && (!end || r.date.getTime() <= end.getTime());
    const rows = all.filter(inRange);

    const sum = (list: ClassFinanceEntry[], key: 'amountBdt' | 'amountUsd' = 'amountBdt') =>
      round2(list.reduce((s, r) => s + (r[key] || 0), 0));
    const inv = rows.filter((r) => r.kind === 'investment');
    const earn = rows.filter((r) => r.kind === 'earning');

    const investmentBdt = sum(inv);
    const earningBdt = sum(earn);
    const feesBdt = round2(earn.reduce((s, r) => s + (r.grossBdt ? r.grossBdt - r.amountBdt : 0), 0));

    const allInvestment = sum(all.filter((r) => r.kind === 'investment'));
    const allEarning = sum(all.filter((r) => r.kind === 'earning'));

    // Balance before the period (for the running balance of the ledger).
    const before = start ? all.filter((r) => r.date.getTime() < start.getTime()) : [];
    const opening = round2(
      before.reduce((s, r) => s + (r.kind === 'earning' ? r.amountBdt : -r.amountBdt), 0),
    );

    // Months of the period, oldest first, with the balance at month end.
    const monthMap = new Map<string, { investment: number; earning: number }>();
    for (const r of rows) {
      const key = dhakaMonth(r.date);
      const m = monthMap.get(key) ?? { investment: 0, earning: 0 };
      m[r.kind] += r.amountBdt;
      monthMap.set(key, m);
    }
    let running = opening;
    const months = [...monthMap.keys()].sort().map((month) => {
      const m = monthMap.get(month)!;
      running += m.earning - m.investment;
      return {
        month,
        investment: round2(m.investment),
        earning: round2(m.earning),
        net: round2(m.earning - m.investment),
        balance: round2(running),
      };
    });

    const yearMap = new Map<number, { investment: number; earning: number; count: number }>();
    for (const r of rows) {
      const y = dhakaYear(r.date);
      const v = yearMap.get(y) ?? { investment: 0, earning: 0, count: 0 };
      v[r.kind] += r.amountBdt;
      v.count += 1;
      yearMap.set(y, v);
    }
    const years = [...yearMap.keys()].sort().map((year) => {
      const v = yearMap.get(year)!;
      return { year, investment: round2(v.investment), earning: round2(v.earning), net: round2(v.earning - v.investment), count: v.count };
    });

    const groupBy = (list: ClassFinanceEntry[], pick: (r: ClassFinanceEntry) => string) => {
      const total = sum(list) || 1;
      const map = new Map<string, { amount: number; count: number; usd: number }>();
      for (const r of list) {
        const key = pick(r) || 'Not set';
        const v = map.get(key) ?? { amount: 0, count: 0, usd: 0 };
        v.amount += r.amountBdt;
        v.usd += r.amountUsd || 0;
        v.count += 1;
        map.set(key, v);
      }
      return [...map.entries()]
        .map(([name, v]) => ({ name, amount: round2(v.amount), usd: round2(v.usd), count: v.count, share: round2((v.amount / total) * 100) }))
        .sort((a, b) => b.amount - a.amount);
    };

    // Renewals: the newest record of each item, due from 30 days ago to a year ahead.
    const now = Date.now();
    const latest = new Map<string, ClassFinanceEntry>();
    for (const r of all.filter((x) => x.kind === 'investment' && x.nextPaymentDate)) {
      const key = r.title.trim().toLowerCase();
      const prev = latest.get(key);
      if (!prev || prev.date.getTime() < r.date.getTime()) latest.set(key, r);
    }
    const renewals = [...latest.values()]
      .filter((r) => {
        const t = r.nextPaymentDate!.getTime();
        return t >= now - 30 * DAY && t <= now + 365 * DAY;
      })
      .sort((a, b) => a.nextPaymentDate!.getTime() - b.nextPaymentDate!.getTime())
      .map((r) => ({
        id: r._id.toHexString(),
        title: r.title,
        category: r.category ?? '',
        nextPaymentDate: r.nextPaymentDate,
        daysLeft: Math.ceil((r.nextPaymentDate!.getTime() - now) / DAY),
        lastAmountBdt: r.amountBdt,
        lastAmountUsd: r.amountUsd ?? null,
      }));

    // Ledger: oldest first, with the running balance.
    let bal = opening;
    const ledgerRows = await this.view(rows);
    const ledger = ledgerRows.map((r) => {
      bal += r.kind === 'earning' ? r.amountBdt : -r.amountBdt;
      return { ...r, balance: round2(bal) };
    });

    return {
      period: { from: start, to: end },
      generatedAt: new Date(),
      summary: {
        investmentBdt,
        earningBdt,
        netBdt: round2(earningBdt - investmentBdt),
        investmentUsd: sum(inv, 'amountUsd'),
        earningUsd: sum(earn, 'amountUsd'),
        feesBdt,
        investmentCount: inv.length,
        earningCount: earn.length,
        // How much of the money put in has come back.
        recoveryPercent: investmentBdt > 0 ? round2((earningBdt / investmentBdt) * 100) : null,
        averageInvestment: inv.length ? round2(investmentBdt / inv.length) : 0,
        largestInvestment: inv.length ? (({ title, amountBdt }) => ({ title, amountBdt }))(inv.reduce((a, b) => (b.amountBdt > a.amountBdt ? b : a))) : null,
        withoutInvoice: rows.filter((r) => !(r.attachmentIds ?? []).length).length,
      },
      allTime: {
        investmentBdt: allInvestment,
        earningBdt: allEarning,
        balanceBdt: round2(allEarning - allInvestment),
        firstDate: all[0]?.date ?? null,
      },
      openingBalance: opening,
      months,
      years,
      investmentByCategory: groupBy(inv, (r) => r.category ?? ''),
      earningBySource: groupBy(earn, (r) => r.category ?? ''),
      investmentByPayer: groupBy(inv, (r) => r.paidBy ?? ''),
      renewals,
      ledger,
    };
  }
}
