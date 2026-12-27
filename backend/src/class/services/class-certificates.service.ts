// backend/src/class/services/class-certificates.service.ts
//
// LMS certificates.
//  - Admin: see who is eligible (attendance % and result % shown), issue,
//    revoke, restore, retry a failed email / SMS.
//  - Student: "my certificates" and the PDF of their own certificate.
//  - Public: verification (called by the existing /certificates/verify route).
//
// No PDF is ever stored. Only this record lives in MongoDB; the PDF is drawn
// on request by the same renderer that made the Workshop-01 certificates.

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomInt } from 'crypto';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { IssueCertificatesDto } from '../dto/class-certificate.dto';
import { ClassCertificate } from '../types/class-certificate.types';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import { avatarOf } from '../utils/class-profile-helpers';
import { ClassAttendanceService } from './class-attendance.service';
import { ClassAuditService } from './class-audit.service';
import { ClassBatchAccessService } from './class-batch-access.service';
import { ClassResultsService } from './class-results.service';

const ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

// Same masking as the Workshop-01 verify page.
export function maskCertEmail(email: string): string {
  const [local, domain] = (email || '').split('@');

  if (!local || !domain) return 'Not available';

  const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);

  return `${visible}***@${domain}`;
}

export function maskCertPhone(phone?: string | null): string {
  if (!phone) return 'Not provided';

  const digits = phone.replace(/\D/g, '');

  return digits.length >= 7
    ? `${digits.slice(0, 3)}${'*'.repeat(Math.max(3, digits.length - 6))}${digits.slice(-3)}`
    : '***';
}

// Bangladesh calendar date (UTC+6, no daylight saving) as YYYY-MM-DD.
export function dhakaDate(date: Date): string {
  return new Date(date.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 10);
}

// "RU-" + batch code + 6 random characters, e.g. RU-RFC-B01-7KQ2XM.
// It always passes the public verify route's /^[A-Z0-9-]{10,70}$/ check.
export function makeCertificateId(batchCode: string): string {
  const code =
    String(batchCode || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 20) || 'LMS';

  const random = Array.from({ length: 6 }, () => ID_CHARS[randomInt(ID_CHARS.length)]).join('');

  return `RU-${code}-${random}`;
}

// The line printed under "for successfully completing the".
export function certificateTitle(cert: Pick<ClassCertificate, 'courseTitle' | 'batchName'>) {
  const title = cert.courseTitle?.trim() || '';
  const batch = cert.batchName?.trim() || '';

  if (!batch || title.toLowerCase().includes(batch.toLowerCase())) return title || batch;

  return title ? `${title} (${batch})` : batch;
}

export function certificateVerifyUrl(certificateId: string): string {
  const base = (process.env.CERT_PUBLIC_BASE_URL || 'https://workshop.researchustad.org').replace(
    /\/$/,
    '',
  );

  return `${base}/certificate/verify/${encodeURIComponent(certificateId)}`;
}

@Injectable()
export class ClassCertificatesService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly access: ClassBatchAccessService,
    private readonly attendance: ClassAttendanceService,
    private readonly results: ClassResultsService,
  ) {}

  /* ------------------------------------------------------------ helpers */

  // Fields the renderer needs (same shape as a Workshop-01 certificate).
  pdfInput(cert: ClassCertificate) {
    return {
      certificateId: cert.certificateId,
      fullName: cert.fullName,
      workshopName: certificateTitle(cert),
      workshopDate: cert.completionDate,
      createdAt: cert.createdAt,
      dateLabel: 'completed on',
    };
  }

  private card(cert: ClassCertificate) {
    return {
      id: cert._id.toHexString(),
      certificateId: cert.certificateId,
      fullName: cert.fullName,
      title: certificateTitle(cert),
      courseTitle: cert.courseTitle,
      batchName: cert.batchName,
      completionDate: cert.completionDate,
      issuedAt: cert.createdAt,
      verifyUrl: certificateVerifyUrl(cert.certificateId),
    };
  }

  private async load(id: string) {
    const cert = await this.db.certificates().findOne({ _id: toObjectId(id, 'Certificate') });

    if (!cert) throw new NotFoundException('Certificate not found');

    return cert;
  }

  // Admin side: the certificate's batch must be manageable by this user.
  private async manageable(user: ClassSessionUser, id: string) {
    const cert = await this.load(id);

    await this.access.manageableBatch(user, cert.batchId.toHexString());

    return cert;
  }

  /* -------------------------------------------------------------- admin */

  batches(user: ClassSessionUser) {
    return this.access.batchOptions(user);
  }

  // Every enrolled student with attendance %, result % and certificate state.
  async students(user: ClassSessionUser, batchId: string) {
    const batch = await this.access.manageableBatch(user, batchId);

    const [students, attendance, gradebook, certs] = await Promise.all([
      this.access.enrolledStudents(batch._id),
      this.attendance.report(user, batchId),
      this.results.gradebook(user, batchId, true),
      this.db.certificates().find({ batchId: batch._id }).toArray(),
    ]);

    const att = new Map(attendance.rows.map((r) => [r.userId, r]));
    const res = new Map(gradebook.rows.map((r) => [r.userId, r]));

    // One certificate per student on the screen: the issued one, otherwise
    // the newest revoked one (the admin may issue a new one then).
    const cert = new Map<string, ClassCertificate>();

    for (const c of [...certs].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())) {
      const key = c.userId.toHexString();
      const current = cert.get(key);

      if (!current || current.status !== 'issued') cert.set(key, c);
    }

    const rows = students.map((student) => {
      const key = student.userId.toHexString();
      const a = att.get(key);
      const r = res.get(key);
      const c = cert.get(key);

      return {
        userId: key,
        fullName: student.fullName,
        studentId: student.studentId,
        email: student.email,
        avatar: student.avatar,
        attendance: {
          attended: a?.attended ?? 0,
          total: a?.total ?? 0,
          percent: a?.percent ?? null,
        },
        // null = nothing was graded in this batch yet.
        resultPercent: gradebook.maxTotal ? r?.percent ?? 0 : null,
        certificate: c
          ? {
              id: c._id.toHexString(),
              certificateId: c.certificateId,
              status: c.status,
              emailStatus: c.emailStatus,
              smsStatus: c.smsStatus,
            }
          : null,
      };
    });

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      defaultCompletionDate: this.defaultCompletionDate(batch.endDate),
      rows,
    };
  }

  // Issued records of a batch with the delivery state of each.
  async list(user: ClassSessionUser, batchId: string) {
    const batch = await this.access.manageableBatch(user, batchId);

    const certs = await this.db
      .certificates()
      .find({ batchId: batch._id })
      .sort({ createdAt: -1 })
      .toArray();

    // Read from the users, not the enrollments: a student who left the batch
    // still has a record here.
    const users = await this.db
      .users()
      .find(
        { _id: { $in: certs.map((c) => c.userId) } },
        { projection: { avatarV: 1, photoUrl: 1 } },
      )
      .toArray();

    const avatars = new Map(users.map((u) => [u._id.toHexString(), avatarOf(u)]));

    return {
      rows: certs.map((c) => ({
        ...this.card(c),
        userId: c.userId.toHexString(),
        avatar: avatars.get(c.userId.toHexString()) ?? null,
        studentId: c.studentId ?? null,
        email: c.email,
        phone: c.phone ?? null,
        status: c.status,
        revokedAt: c.revokedAt ?? null,
        revokeReason: c.revokeReason ?? '',
        emailStatus: c.emailStatus,
        emailError: c.emailError ?? '',
        emailAttempts: c.emailAttempts,
        smsStatus: c.smsStatus,
        smsError: c.smsError ?? '',
        smsAttempts: c.smsAttempts,
        issuedByName: c.issuedByName,
      })),
    };
  }

  private defaultCompletionDate(endDate?: Date) {
    const now = new Date();

    return dhakaDate(endDate && endDate.getTime() < now.getTime() ? endDate : now);
  }

  private resolveCompletionDate(input: string | undefined, endDate?: Date) {
    if (!input) return this.defaultCompletionDate(endDate);

    const parsed = new Date(`${input}T00:00:00.000Z`);

    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== input) {
      throw new BadRequestException('The completion date is not a real date.');
    }

    if (input > dhakaDate(new Date())) {
      throw new BadRequestException('The completion date cannot be in the future.');
    }

    return input;
  }

  async issue(
    user: ClassSessionUser,
    batchId: string,
    dto: IssueCertificatesDto,
    ip: string,
  ) {
    const batch = await this.access.manageableBatch(user, batchId);
    const completionDate = this.resolveCompletionDate(dto.completionDate, batch.endDate);

    const requested = Array.from(new Set(dto.userIds));
    const enrolled = await this.access.enrolledStudents(batch._id);
    const enrolledSet = new Set(enrolled.map((s) => s.userId.toHexString()));

    const notEligible = requested.filter((id) => !enrolledSet.has(id));
    const eligible = requested.filter((id) => enrolledSet.has(id));

    const course = await this.db.courses().findOne({ _id: batch.courseId });
    const courseTitle = course?.title ?? batch.name;

    // Only an ISSUED certificate blocks a new one; a revoked one does not.
    const existing = await this.db
      .certificates()
      .find({
        batchId: batch._id,
        status: 'issued',
        userId: { $in: eligible.map((id) => new ObjectId(id)) },
      })
      .toArray();

    const hasCert = new Set(existing.map((c) => c.userId.toHexString()));
    const alreadyIssued = eligible.filter((id) => hasCert.has(id));
    const toCreate = eligible.filter((id) => !hasCert.has(id));

    // Profile details (university, department, phone) come from the
    // confirmed Batch-01 registration, never from the browser.
    const users = await this.db
      .users()
      .find({ _id: { $in: toCreate.map((id) => new ObjectId(id)) } })
      .toArray();

    const regIds = users
      .map((u) => u.batchRegistrationId)
      .filter((id): id is ObjectId => Boolean(id));

    const registrations = regIds.length
      ? await this.db.batchRegistrations().find({ _id: { $in: regIds } }).toArray()
      : [];

    const regMap = new Map(registrations.map((r: any) => [r._id.toHexString(), r]));

    let created = 0;
    let duplicates = 0;

    for (const student of users) {
      const reg: any = student.batchRegistrationId
        ? regMap.get(student.batchRegistrationId.toHexString())
        : undefined;

      const phone = String(reg?.whatsapp || student.phone || '').trim();
      const now = new Date();

      const base: Omit<ClassCertificate, '_id' | 'certificateId'> = {
        batchId: batch._id,
        courseId: batch.courseId,
        userId: student._id,
        studentId: student.studentId,
        fullName: student.fullName,
        email: student.email,
        phone: phone || undefined,
        universityName: reg?.universityName?.trim() || undefined,
        department: reg?.department?.trim() || undefined,
        courseTitle,
        batchName: batch.name,
        completionDate,
        status: 'issued',
        emailStatus: 'queued',
        emailAttempts: 0,
        smsStatus: phone ? 'queued' : 'skipped',
        smsAttempts: 0,
        issuedBy: user.id,
        issuedByName: user.fullName,
        createdAt: now,
        updatedAt: now,
      };

      let saved = false;

      // A clash on the random ID is astronomically rare; try again anyway.
      for (let attempt = 0; attempt < 5 && !saved; attempt++) {
        try {
          await this.db
            .certificates()
            .insertOne({ ...base, certificateId: makeCertificateId(batch.code) } as ClassCertificate);
          saved = true;
          created += 1;
        } catch (error: any) {
          if (error?.code !== 11000) throw error;

          // Same student + batch already has one (parallel request).
          if (
            await this.db
              .certificates()
              .findOne({ batchId: batch._id, userId: student._id, status: 'issued' })
          ) {
            duplicates += 1;
            break;
          }
        }
      }
    }

    await this.audit.record({
      action: 'certificate.issue',
      ...this.audit.actor(user),
      targetType: 'batch',
      targetId: batch._id.toHexString(),
      targetLabel: batch.code,
      meta: {
        requested: requested.length,
        created,
        alreadyIssued: alreadyIssued.length + duplicates,
        notEligible: notEligible.length,
        completionDate,
      },
      ip,
    });

    return {
      success: true,
      requested: requested.length,
      created,
      alreadyIssued: alreadyIssued.length + duplicates,
      notEligible,
      message: 'Certificates issued. The email and SMS are sent in a few seconds.',
    };
  }

  // Failed email / SMS go back to the queue.
  async retry(user: ClassSessionUser, id: string, ip: string) {
    const cert = await this.manageable(user, id);

    if (cert.status === 'revoked') {
      throw new BadRequestException('A revoked certificate cannot be sent.');
    }

    let requeued = 0;

    for (const channel of ['email', 'sms'] as const) {
      const result = await this.db.certificates().updateOne(
        { _id: cert._id, status: 'issued', [`${channel}Status`]: 'failed' },
        {
          $set: { [`${channel}Status`]: 'queued', updatedAt: new Date() },
          $unset: { [`${channel}Error`]: '' },
        },
      );

      requeued += result?.modifiedCount ?? 0;
    }

    if (!requeued) {
      throw new ConflictException('There is no failed message to send again.');
    }

    await this.audit.record({
      action: 'certificate.retry',
      ...this.audit.actor(user),
      targetType: 'certificate',
      targetId: id,
      targetLabel: cert.certificateId,
      ip,
    });

    return { success: true, requeued };
  }

  async revoke(user: ClassSessionUser, id: string, reason: string | undefined, ip: string) {
    const cert = await this.manageable(user, id);

    const result = await this.db.certificates().updateOne(
      { _id: cert._id, status: 'issued' },
      {
        $set: {
          status: 'revoked',
          revokedAt: new Date(),
          revokedBy: user.id,
          revokeReason: (reason ?? '').trim().slice(0, 300),
          updatedAt: new Date(),
        },
      },
    );

    if (!result?.modifiedCount) {
      throw new ConflictException('This certificate is already revoked.');
    }

    await this.audit.record({
      action: 'certificate.revoke',
      ...this.audit.actor(user),
      targetType: 'certificate',
      targetId: id,
      targetLabel: cert.certificateId,
      meta: { reason: (reason ?? '').trim().slice(0, 300) },
      ip,
    });

    return { success: true };
  }

  async restore(user: ClassSessionUser, id: string, ip: string) {
    const cert = await this.manageable(user, id);

    if (cert.status !== 'revoked') {
      throw new ConflictException('This certificate is not revoked.');
    }

    const newer = await this.db
      .certificates()
      .findOne({ batchId: cert.batchId, userId: cert.userId, status: 'issued' });

    if (newer) {
      throw new ConflictException(
        'This student already has a new certificate. Revoke it first if you want this one back.',
      );
    }

    let result;

    try {
      result = await this.db.certificates().updateOne(
        { _id: cert._id, status: 'revoked' },
        {
          $set: { status: 'issued', updatedAt: new Date() },
          $unset: { revokedAt: '', revokedBy: '', revokeReason: '' },
        },
      );
    } catch (error: any) {
      // Someone issued a new certificate in the same moment.
      if (error?.code === 11000) {
        throw new ConflictException('This student already has a new certificate.');
      }

      throw error;
    }

    if (!result?.modifiedCount) {
      throw new ConflictException('This certificate is not revoked.');
    }

    await this.audit.record({
      action: 'certificate.restore',
      ...this.audit.actor(user),
      targetType: 'certificate',
      targetId: id,
      targetLabel: cert.certificateId,
      ip,
    });

    return { success: true };
  }

  // Admin / Super Admin may open any certificate of a batch they manage.
  async adminPdfSource(user: ClassSessionUser, id: string) {
    const cert = await this.manageable(user, id);

    return { cert, input: this.pdfInput(cert) };
  }

  /* ------------------------------------------------------------ student */

  async mine(user: ClassSessionUser) {
    const certs = await this.db
      .certificates()
      .find({ userId: new ObjectId(user.id), status: 'issued' })
      .sort({ createdAt: -1 })
      .toArray();

    return { rows: certs.map((c) => this.card(c)) };
  }

  // A student can open only their own, not revoked, certificate.
  async minePdfSource(user: ClassSessionUser, certificateId: string) {
    const cert = await this.db.certificates().findOne({
      certificateId,
      userId: new ObjectId(user.id),
      status: 'issued',
    });

    if (!cert) throw new NotFoundException('Certificate not found');

    return { cert, input: this.pdfInput(cert) };
  }

  /* ------------------------------------------------------------- public */

  // Same answer shape as the Workshop-01 verification.
  async verify(certificateId: string) {
    const cert = await this.db.certificates().findOne({ certificateId });

    if (!cert) throw new NotFoundException('Certificate not found');

    return {
      verified: cert.status === 'issued',
      status: cert.status,
      certificateId: cert.certificateId,
      participantName: cert.fullName,
      workshopName: certificateTitle(cert),
      workshopDate: cert.completionDate,
      maskedEmail: maskCertEmail(cert.email),
      maskedPhone: maskCertPhone(cert.phone),
      issuedAt: cert.createdAt,
    };
  }
}