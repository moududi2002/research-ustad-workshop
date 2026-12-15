// backend/src/class/services/class-student-profile.service.ts
//
// Students keep their own details up to date.
//
//   - Full name (once; an Admin can quietly allow one more change), phone,
//     university, department and academic status: saved at once.
//   - Email: asked for; an Admin approves; the student enters a code sent to
//     the new address; then it changes.
//
// One save writes every copy of the person, so all pages show the same:
//   LMS account, student registry (marked as "changed by the student", so the
//   registry sync keeps it), every registration form record (Batch-01 and the
//   workshop), certificates (always the current name), forum posts and
//   resource comments.

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { ObjectId } from 'mongodb';
import { In, Repository } from 'typeorm';

import { Registration } from '../../registrations/registration.entity';
import { classJwtSecret } from '../config/class.constants';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassEmailRequest } from '../types/class-email-request.types';
import { ClassStudentRecord } from '../types/class-student-registry.types';
import { ClassSessionUser, ClassUser } from '../types/class.types';
import { escapeRegex } from '../utils/class-helpers';
import { throttle } from '../utils/rate-limit';
import { ClassAuditService } from './class-audit.service';
import { normalizeBdPhone } from './class-certificate-delivery.service';
import { ClassMailService } from './class-mail.service';

export const ACADEMIC_STATUSES = [
  'Undergraduate Student',
  "Master's Student",
  'Recent Graduate',
  'Researcher',
  'Higher Study Applicant',
  'Other',
] as const;

export const DETAIL_FIELDS = ['fullName', 'phone', 'university', 'department', 'academicStatus'] as const;
export type DetailField = (typeof DETAIL_FIELDS)[number];
export type DetailChanges = Partial<Record<DetailField, string>>;

const EMAIL = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/;
const CODE_MINUTES = 30;
const MAX_CODE_ATTEMPTS = 5;

const clip = (value: unknown, max: number) => String(value ?? '').trim().replace(/\s+/g, ' ').slice(0, max);

// 8801712345678 / +880 1712-345678 -> 01712345678 (null = not a BD mobile)
export function localMobile(value: string): string | null {
  try {
    const n = normalizeBdPhone(value);
    return n ? `0${n.slice(3)}` : null;
  } catch {
    return null;
  }
}

@Injectable()
export class ClassStudentProfileService {
  private readonly logger = new Logger(ClassStudentProfileService.name);

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly mail: ClassMailService,
    @InjectRepository(Registration)
    private readonly workshopRepo: Repository<Registration>,
  ) {}

  /* ======================================================== the copies */

  private recordOf(user: ClassUser): Promise<ClassStudentRecord | null> {
    return this.db.students().findOne(
      user.studentId
        ? { $or: [{ studentId: user.studentId }, { emailNormalized: user.emailNormalized }] }
        : { emailNormalized: user.emailNormalized },
    );
  }

  // Registration IDs of the person (to find the form records).
  private idsOf(record: ClassStudentRecord | null): string[] {
    if (!record) return [];
    return [...new Set([...(record.aliases ?? []), ...(record.programs ?? []).map((p) => p.registrationId)])].filter(Boolean);
  }

  /**
   * Writes changed details to every copy of the person. Used by the
   * student's own profile and by Admin edits. `byStudent` marks the
   * registry fields as the student's own (the registry sync keeps them).
   */
  async syncDetails(user: ClassUser, changes: DetailChanges, byStudent: boolean) {
    const now = new Date();
    const fields = DETAIL_FIELDS.filter((f) => changes[f] !== undefined);
    if (!fields.length) return;

    // Taken before anything is written.
    const oldName = user.fullName;
    const oldEmail = user.emailNormalized;

    // 1. LMS account (name, phone).
    const userSet: Record<string, unknown> = { updatedAt: now };
    if (changes.fullName !== undefined) userSet.fullName = changes.fullName;
    if (changes.phone !== undefined) userSet.phone = changes.phone;
    if (Object.keys(userSet).length > 1) await this.db.users().updateOne({ _id: user._id }, { $set: userSet });

    // 2. Student registry.
    const record = user.role === 'student' ? await this.recordOf(user) : null;
    if (record) {
      const set: Record<string, unknown> = { updatedAt: now };
      for (const f of fields) set[f] = changes[f];
      const update: Record<string, any> = { $set: set };
      if (byStudent) update.$addToSet = { selfEdited: { $each: fields } };
      await this.db.students().updateOne({ _id: record._id }, update);
    }

    // 3. Registration form records (field names of the forms).
    const form: Record<string, string> = {};
    if (changes.fullName !== undefined) form.fullName = changes.fullName;
    if (changes.phone !== undefined) form.whatsapp = changes.phone;
    if (changes.university !== undefined) form.universityName = changes.university;
    if (changes.department !== undefined) form.department = changes.department;
    if (changes.academicStatus !== undefined) form.academicStatus = changes.academicStatus;

    if (user.role === 'student' && Object.keys(form).length) {
      const ids = this.idsOf(record);
      const emails = [...new Set([oldEmail, record?.emailNormalized].filter(Boolean))] as string[];

      await this.db
        .batchRegistrations()
        .updateMany(
          { $or: [{ registrationId: { $in: ids } }, { emailNormalized: { $in: emails } }] },
          { $set: { ...form, updatedAt: now } },
        );

      try {
        const rows = await this.workshopRepo.find({
          where: [...(ids.length ? [{ registrationId: In(ids) }] : []), ...emails.map((email) => ({ email }))],
        });
        if (rows.length) await this.workshopRepo.update({ id: In(rows.map((r) => r.id)) }, form);
      } catch (error: any) {
        // The workshop database being down must not stop the LMS save.
        this.logger.warn(`Workshop registration update failed: ${error?.message ?? error}`);
      }
    }

    const id = user._id.toHexString();

    // 4. Certificates show the current details.
    const cert: Record<string, string> = {};
    if (changes.fullName !== undefined) cert.fullName = changes.fullName;
    if (changes.phone !== undefined) cert.phone = changes.phone;
    if (changes.university !== undefined) cert.universityName = changes.university;
    if (changes.department !== undefined) cert.department = changes.department;
    if (Object.keys(cert).length) {
      await this.db.certificates().updateMany({ userId: user._id }, { $set: { ...cert, updatedAt: now } });
    }

    // 5. Old posts and comments show the new name.
    if (changes.fullName !== undefined && changes.fullName !== oldName) {
      const name = changes.fullName;
      const posts = await this.db.forumPosts().find({ authorId: id }, { projection: { threadId: 1 } }).toArray();
      const threadIds = [...new Set(posts.map((p) => p.threadId.toHexString()))].map((t) => new ObjectId(t));

      await Promise.all([
        this.db.forumThreads().updateMany({ authorId: id }, { $set: { authorName: name } }),
        this.db.forumPosts().updateMany({ authorId: id }, { $set: { authorName: name } }),
        // "Last reply by" of threads this person replied in.
        this.db
          .forumThreads()
          .updateMany(
            { $or: [{ authorId: id }, { _id: { $in: threadIds } }], lastPostByName: oldName },
            { $set: { lastPostByName: name } },
          ),
        this.db
          .resources()
          .updateMany(
            { 'comments.userId': id },
            { $set: { 'comments.$[c].name': name } },
            { arrayFilters: [{ 'c.userId': id }] },
          ),
      ]);
    }
  }

  /** The account email changes everywhere (after approval and the code). */
  async syncEmail(user: ClassUser, newEmail: string) {
    const email = newEmail.trim();
    const normalized = email.toLowerCase();
    const now = new Date();
    const record = user.role === 'student' ? await this.recordOf(user) : null;
    const ids = this.idsOf(record);
    const oldEmails = [...new Set([user.emailNormalized, record?.emailNormalized].filter(Boolean))] as string[];
    const userSnapshot = { ...user };

    await this.ensureEmailFree(normalized, userSnapshot, record);

    await this.db
      .users()
      .updateOne({ _id: user._id }, { $set: { email: normalized, emailNormalized: normalized, updatedAt: now } });

    if (record) {
      await this.db
        .students()
        .updateOne({ _id: record._id }, { $set: { email: normalized, emailNormalized: normalized, updatedAt: now } });
    }

    await this.db
      .batchRegistrations()
      .updateMany(
        { $or: [{ registrationId: { $in: ids } }, { emailNormalized: { $in: oldEmails } }] },
        { $set: { email: normalized, emailNormalized: normalized, updatedAt: now } },
      );

    try {
      const rows = await this.workshopRepo.find({
        where: [...(ids.length ? [{ registrationId: In(ids) }] : []), ...oldEmails.map((e) => ({ email: e }))],
      });
      // The workshop table allows one row per email.
      if (rows.length === 1) await this.workshopRepo.update({ id: rows[0].id }, { email: normalized });
    } catch (error: any) {
      this.logger.warn(`Workshop registration email update failed: ${error?.message ?? error}`);
    }

    await this.db.certificates().updateMany({ userId: user._id }, { $set: { email: normalized, updatedAt: now } });
  }

  private async ensureEmailFree(normalized: string, user: ClassUser, record: ClassStudentRecord | null) {
    if (!EMAIL.test(normalized)) throw new BadRequestException('Enter a valid email address.');
    if (normalized === user.emailNormalized) throw new BadRequestException('This is already your email.');

    const [otherUser, otherRecord, otherForm] = await Promise.all([
      this.db.users().findOne({ emailNormalized: normalized, _id: { $ne: user._id } }),
      this.db.students().findOne({ emailNormalized: normalized, ...(record ? { _id: { $ne: record._id } } : {}) }),
      this.db
        .batchRegistrations()
        .findOne({ emailNormalized: normalized, registrationId: { $nin: this.idsOf(record) } }),
    ]);

    if (otherUser || otherRecord || otherForm) {
      throw new ConflictException('This email is already used by another account or registration.');
    }

    try {
      const rows = await this.workshopRepo.find({ where: { email: normalized } });
      if (rows.some((r) => !this.idsOf(record).includes(r.registrationId))) {
        throw new ConflictException('This email is already used by another registration.');
      }
    } catch (error) {
      if (error instanceof ConflictException) throw error;
    }
  }

  /* ===================================================== student: details */

  private async me(me: ClassSessionUser): Promise<ClassUser> {
    const user = await this.db.users().findOne({ _id: new ObjectId(me.id) });
    if (!user) throw new NotFoundException('Profile not found.');
    if (user.role !== 'student') throw new ForbiddenException('Only students change their details here.');
    return user;
  }

  canChangeName(user: ClassUser) {
    return (user.nameChangesLeft ?? 1) > 0;
  }

  async updateMine(me: ClassSessionUser, input: DetailChanges, ip: string) {
    throttle(`profile-details:${me.id}`, 20, 60 * 60 * 1000);

    const user = await this.me(me);
    const record = await this.recordOf(user);

    const current: Record<DetailField, string> = {
      fullName: user.fullName,
      phone: record?.phone || user.phone || '',
      university: record?.university || '',
      department: record?.department || '',
      academicStatus: record?.academicStatus || '',
    };

    const changes: DetailChanges = {};

    if (input.fullName !== undefined) {
      const name = clip(input.fullName, 100);
      if (name !== current.fullName) {
        if (!this.canChangeName(user)) throw new ForbiddenException('Your name cannot be changed.');
        if (name.length < 2 || !/\p{L}/u.test(name)) throw new BadRequestException('Enter your full name.');
        changes.fullName = name;
      }
    }

    if (input.phone !== undefined) {
      const raw = clip(input.phone, 30);
      if (raw !== current.phone) {
        const phone = localMobile(raw);
        if (!phone) throw new BadRequestException('Enter a valid Bangladesh mobile number (01XXXXXXXXX).');
        if (phone !== current.phone) changes.phone = phone;
      }
    }

    if (input.university !== undefined) {
      const value = clip(input.university, 150);
      if (value !== current.university) {
        if (value.length < 2) throw new BadRequestException('Enter your university or institution.');
        changes.university = value;
      }
    }

    if (input.department !== undefined) {
      const value = clip(input.department, 150);
      if (value !== current.department) changes.department = value;
    }

    if (input.academicStatus !== undefined) {
      const value = clip(input.academicStatus, 60);
      if (value !== current.academicStatus) {
        if (!(ACADEMIC_STATUSES as readonly string[]).includes(value)) throw new BadRequestException('Choose your academic status.');
        changes.academicStatus = value;
      }
    }

    const fields = Object.keys(changes) as DetailField[];
    if (!fields.length) return { changed: [] };

    await this.syncDetails(user, changes, true);

    if (changes.fullName) {
      await this.db
        .users()
        .updateOne({ _id: user._id }, { $set: { nameChangesLeft: Math.max(0, (user.nameChangesLeft ?? 1) - 1) } });
    }

    await this.audit.record({
      action: 'profile.details_updated',
      ...this.audit.actor(me),
      targetType: 'user',
      targetId: me.id,
      targetLabel: user.email,
      meta: Object.fromEntries(fields.map((f) => [f, { from: current[f] || null, to: changes[f] || null }])),
      ip,
    });

    return { changed: fields };
  }

  /* ======================================================= student: email */

  private requestView(r: ClassEmailRequest | null) {
    if (!r) return null;
    return {
      id: r._id.toHexString(),
      newEmail: r.newEmail,
      reason: r.reason,
      status: r.status,
      note: r.note ?? null,
      createdAt: r.createdAt,
      decidedAt: r.decidedAt ?? null,
      codeSentAt: r.codeSentAt ?? null,
      completedAt: r.completedAt ?? null,
    };
  }

  // The latest request (an old finished one only for 14 days).
  async myRequest(me: ClassSessionUser) {
    const [r = null] = await this.db
      .emailRequests()
      .find({ userId: new ObjectId(me.id) })
      .sort({ createdAt: -1 })
      .limit(1)
      .toArray();

    if (r && ['done', 'rejected', 'cancelled'].includes(r.status)) {
      const at = r.completedAt ?? r.decidedAt ?? r.updatedAt;
      if (Date.now() - at.getTime() > 14 * 86400_000) return null;
    }

    return this.requestView(r);
  }

  async requestEmail(me: ClassSessionUser, input: { newEmail: string; reason: string }, ip: string) {
    throttle(`email-request:${me.id}`, 5, 24 * 60 * 60 * 1000);

    const user = await this.me(me);
    const record = await this.recordOf(user);
    const newEmail = clip(input.newEmail, 160).toLowerCase();
    const reason = clip(input.reason, 500);

    if (reason.length < 5) throw new BadRequestException('Write why you need to change the email.');
    await this.ensureEmailFree(newEmail, user, record);

    const open = await this.db
      .emailRequests()
      .findOne({ userId: user._id, status: { $in: ['pending', 'approved'] } });
    if (open) throw new ConflictException('You already have a request. Wait for it, or cancel it first.');

    const now = new Date();
    const doc: ClassEmailRequest = {
      _id: new ObjectId(),
      userId: user._id,
      studentId: user.studentId,
      fullName: user.fullName,
      currentEmail: user.email,
      newEmail,
      newEmailNormalized: newEmail,
      reason,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    if (!doc.studentId) delete doc.studentId;

    await this.db.emailRequests().insertOne(doc);
    await this.audit.record({
      action: 'profile.email_requested',
      ...this.audit.actor(me),
      targetType: 'user',
      targetId: me.id,
      targetLabel: `${user.email} -> ${newEmail}`,
      ip,
    });

    return this.requestView(doc);
  }

  async cancelMine(me: ClassSessionUser, ip: string) {
    const doc = await this.db
      .emailRequests()
      .findOne({ userId: new ObjectId(me.id), status: { $in: ['pending', 'approved'] } });
    if (!doc) throw new NotFoundException('No open request.');

    await this.db
      .emailRequests()
      .updateOne({ _id: doc._id }, { $set: { status: 'cancelled', updatedAt: new Date() }, $unset: { codeHash: '' } });

    await this.audit.record({
      action: 'profile.email_request_cancelled',
      ...this.audit.actor(me),
      targetType: 'user',
      targetId: me.id,
      targetLabel: doc.newEmail,
      ip,
    });
    return this.requestView({ ...doc, status: 'cancelled' });
  }

  private hash(id: string, code: string) {
    return createHmac('sha256', classJwtSecret()).update(`email-change:${id}:${code}`).digest('hex');
  }

  async sendCode(me: ClassSessionUser) {
    throttle(`email-code:${me.id}`, 5, 60 * 60 * 1000);

    const user = await this.me(me);
    const r = await this.db.emailRequests().findOne({ userId: user._id, status: 'approved' });
    if (!r) throw new BadRequestException('No approved request.');

    if (r.codeSentAt && Date.now() - r.codeSentAt.getTime() < 60_000) {
      throw new BadRequestException('Wait a minute before asking for a new code.');
    }

    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    const now = new Date();

    await this.db.emailRequests().updateOne(
      { _id: r._id },
      {
        $set: {
          codeHash: this.hash(r._id.toHexString(), code),
          codeExpiresAt: new Date(now.getTime() + CODE_MINUTES * 60_000),
          codeAttempts: 0,
          codeSentAt: now,
          updatedAt: now,
        },
      },
    );

    try {
      await this.mail.sendEmailChangeCode(r.newEmail, user.fullName, code);
    } catch (error: any) {
      this.logger.error(`Email change code failed for ${r.newEmail}: ${error?.message ?? error}`);
      throw new BadRequestException('The code could not be sent. Try again in a few minutes.');
    }

    return { sentTo: r.newEmail, minutes: CODE_MINUTES };
  }

  async confirmCode(me: ClassSessionUser, code: string, ip: string) {
    throttle(`email-confirm:${me.id}`, 10, 60 * 60 * 1000);

    const user = await this.me(me);
    const r = await this.db.emailRequests().findOne({ userId: user._id, status: 'approved' });
    if (!r || !r.codeHash || !r.codeExpiresAt) throw new BadRequestException('Ask for a code first.');
    if (r.codeExpiresAt < new Date()) throw new BadRequestException('The code has expired. Ask for a new one.');
    if ((r.codeAttempts ?? 0) >= MAX_CODE_ATTEMPTS) throw new BadRequestException('Too many wrong codes. Ask for a new one.');

    const given = Buffer.from(this.hash(r._id.toHexString(), String(code || '').trim()), 'hex');
    const expected = Buffer.from(r.codeHash, 'hex');

    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      await this.db.emailRequests().updateOne({ _id: r._id }, { $inc: { codeAttempts: 1 } });
      throw new BadRequestException('Wrong code.');
    }

    const oldEmail = user.email;
    await this.syncEmail(user, r.newEmail);

    const now = new Date();
    await this.db
      .emailRequests()
      .updateOne({ _id: r._id }, { $set: { status: 'done', completedAt: now, updatedAt: now }, $unset: { codeHash: '' } });

    await this.audit.record({
      action: 'profile.email_changed',
      ...this.audit.actor(me),
      targetType: 'user',
      targetId: me.id,
      targetLabel: `${oldEmail} -> ${r.newEmail}`,
      ip,
    });

    this.mail.sendEmailChanged(oldEmail, user.fullName, r.newEmail).catch(() => undefined);

    return { email: r.newEmail };
  }

  /* ============================================================== admin */

  private adminView(r: ClassEmailRequest) {
    return {
      ...this.requestView(r)!,
      userId: r.userId.toHexString(),
      studentId: r.studentId ?? null,
      fullName: r.fullName,
      currentEmail: r.currentEmail,
      decidedByName: r.decidedByName ?? null,
    };
  }

  async listRequests(status?: string) {
    const filter: Record<string, unknown> = {};
    if (status === 'open') filter.status = { $in: ['pending', 'approved'] };
    else if (status && ['pending', 'approved', 'done', 'rejected', 'cancelled'].includes(status)) filter.status = status;

    const [rows, pending] = await Promise.all([
      this.db.emailRequests().find(filter).sort({ createdAt: -1 }).limit(300).toArray(),
      this.db.emailRequests().countDocuments({ status: 'pending' }),
    ]);

    return { rows: rows.map((r) => this.adminView(r)), pending };
  }

  async decide(admin: ClassSessionUser, id: string, approve: boolean, note: string, ip: string) {
    if (!ObjectId.isValid(id)) throw new NotFoundException('Request not found.');
    const r = await this.db.emailRequests().findOne({ _id: new ObjectId(id) });
    if (!r) throw new NotFoundException('Request not found.');
    if (r.status !== 'pending') throw new BadRequestException('This request is already decided.');

    const text = clip(note, 500);
    if (!approve && text.length < 3) throw new BadRequestException('Write why it is rejected (the student sees it).');

    // The address may have been taken meanwhile.
    if (approve) {
      const user = await this.db.users().findOne({ _id: r.userId });
      if (!user) throw new NotFoundException('The student account no longer exists.');
      await this.ensureEmailFree(r.newEmailNormalized, user, await this.recordOf(user));
    }

    const now = new Date();
    await this.db.emailRequests().updateOne(
      { _id: r._id, status: 'pending' },
      {
        $set: {
          status: approve ? 'approved' : 'rejected',
          note: text || undefined,
          decidedById: admin.id,
          decidedByName: admin.fullName,
          decidedAt: now,
          updatedAt: now,
        },
      },
    );

    await this.audit.record({
      action: approve ? 'profile.email_request_approved' : 'profile.email_request_rejected',
      ...this.audit.actor(admin),
      targetType: 'user',
      targetId: r.userId.toHexString(),
      targetLabel: `${r.currentEmail} -> ${r.newEmail}`,
      meta: text ? { note: text } : undefined,
      ip,
    });

    return this.adminView((await this.db.emailRequests().findOne({ _id: r._id }))!);
  }

  // Students, for "allow one more name change".
  async searchStudents(q: string) {
    const text = clip(q, 80);
    if (text.length < 2) return [];
    const regex = new RegExp(escapeRegex(text), 'i');

    const users = await this.db
      .users()
      .find({ role: 'student', $or: [{ fullName: regex }, { email: regex }, { studentId: regex }, { phone: regex }] })
      .sort({ fullName: 1 })
      .limit(20)
      .toArray();

    return users.map((u) => ({
      id: u._id.toHexString(),
      fullName: u.fullName,
      email: u.email,
      studentId: u.studentId ?? null,
      canChangeName: this.canChangeName(u),
    }));
  }

  async allowNameChange(admin: ClassSessionUser, userId: string, ip: string) {
    if (!ObjectId.isValid(userId)) throw new NotFoundException('Student not found.');
    const user = await this.db.users().findOne({ _id: new ObjectId(userId), role: 'student' });
    if (!user) throw new NotFoundException('Student not found.');

    await this.db.users().updateOne({ _id: user._id }, { $set: { nameChangesLeft: 1, updatedAt: new Date() } });
    await this.audit.record({
      action: 'profile.name_change_allowed',
      ...this.audit.actor(admin),
      targetType: 'user',
      targetId: userId,
      targetLabel: `${user.fullName} (${user.email})`,
      ip,
    });

    return { ok: true };
  }

  // For the staff notification bell.
  pendingSince(since: Date) {
    return this.db.emailRequests().find({ status: 'pending', createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(20).toArray();
  }
}
