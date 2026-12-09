// backend/src/class/services/class-messages.service.ts
//
// Sends a published notice to students by email and / or SMS.
//
// Nothing is sent automatically. A manager picks the channels on purpose.
// SMS costs money, so only an Admin can send it. One row is stored per
// notice, student and channel, and a unique index on those three values
// means a notice can never reach the same student twice on the same
// channel, even if the button is pressed twice.

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { SendNoticeDto } from '../dto/class-community.dto';
import { ClassNotice } from '../types/class-engage.types';
import {
  ClassNoticeDelivery,
  DeliveryChannel,
  DeliveryStatus,
} from '../types/class-community.types';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import { throttle } from '../utils/rate-limit';
import { ClassAuditService } from './class-audit.service';
import { ClassBatchAccessService } from './class-batch-access.service';
import { normalizeBdPhone } from './class-certificate-delivery.service';

export const MAX_DELIVERY_ATTEMPTS = 5;

interface Recipient {
  userId: ObjectId;
  fullName: string;
  email: string | null;
  phone: string | null;
}

const isDuplicate = (error: unknown) => (error as { code?: number })?.code === 11000;

@Injectable()
export class ClassMessagesService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly access: ClassBatchAccessService,
  ) {}

  // Same rule as editing a notice: a notice for every batch belongs to the
  // Admin; a batch notice belongs to whoever manages that batch.
  private async loadNotice(user: ClassSessionUser, id: string) {
    const notice = await this.db.notices().findOne({ _id: toObjectId(id, 'Notice') });

    if (!notice) throw new NotFoundException('Notice not found');

    if (notice.batchId === null) {
      if (!this.access.isStaffAdmin(user)) {
        throw new ForbiddenException('Only an Admin can send a notice for every batch.');
      }

      return { notice, label: 'all batches' };
    }

    const batch = await this.access.manageableBatch(user, notice.batchId.toHexString());

    return { notice, label: batch.code };
  }

  private assertSendable(notice: ClassNotice) {
    if (notice.status !== 'published') {
      throw new BadRequestException('Publish the notice before sending it.');
    }

    if (notice.publishAt && notice.publishAt.getTime() > Date.now()) {
      throw new BadRequestException('This notice is scheduled for later. Send it after it is shown.');
    }
  }

  /* ------------------------------------------------------- recipients */

  // Enrolled, active students with the contact details they have.
  private async recipients(notice: ClassNotice): Promise<Recipient[]> {
    const filter: Record<string, any> = { status: { $in: ['active', 'completed'] } };

    if (notice.batchId) {
      filter.batchId = notice.batchId;
    } else {
      const courses = await this.db.courses().find({ status: 'published' }).toArray();

      filter.courseId = { $in: courses.map((c) => c._id) };
    }

    const enrollments = await this.db.enrollments().find(filter).toArray();
    const userIds = [...new Map(enrollments.map((e) => [e.userId.toHexString(), e.userId])).values()];

    if (!userIds.length) return [];

    const users = await this.db
      .users()
      .find({ _id: { $in: userIds }, role: 'student', status: 'active' })
      .toArray();

    const regIds = users
      .map((u) => u.batchRegistrationId)
      .filter((id): id is ObjectId => Boolean(id));

    const regs = regIds.length
      ? await this.db.batchRegistrations().find({ _id: { $in: regIds } }).toArray()
      : [];

    const whatsapp = new Map(regs.map((r: any) => [r._id.toHexString(), String(r.whatsapp || '')]));

    return users
      .map((u) => {
        const raw =
          (u.batchRegistrationId && whatsapp.get(u.batchRegistrationId.toHexString())) ||
          u.phone ||
          '';

        let phone: string | null = null;

        try {
          phone = raw ? normalizeBdPhone(raw) : null;
        } catch {
          phone = null;
        }

        return {
          userId: u._id,
          fullName: u.fullName,
          email: u.email ? String(u.email).trim() : null,
          phone,
        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  /* ----------------------------------------------------------- status */

  async status(user: ClassSessionUser, id: string) {
    const { notice } = await this.loadNotice(user, id);
    const people = await this.recipients(notice);
    const rows = await this.db.noticeDeliveries().find({ noticeId: notice._id }).toArray();

    const count = (channel: DeliveryChannel) => {
      const out: Record<DeliveryStatus, number> = { queued: 0, sending: 0, sent: 0, failed: 0 };

      for (const r of rows) if (r.channel === channel) out[r.status] += 1;

      return out;
    };

    const failed = rows
      .filter((r) => r.status === 'failed')
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, 20)
      .map((r) => ({
        id: r._id.toHexString(),
        name: r.fullName,
        channel: r.channel,
        error: r.error ?? 'Failed',
        attempts: r.attempts,
        canRetry: r.attempts < MAX_DELIVERY_ATTEMPTS,
      }));

    return {
      notice: { id: notice._id.toHexString(), title: notice.title },
      sendable: notice.status === 'published' && !(notice.publishAt && notice.publishAt.getTime() > Date.now()),
      canSms: this.access.isStaffAdmin(user),
      recipients: {
        students: people.length,
        withEmail: people.filter((p) => p.email).length,
        withPhone: people.filter((p) => p.phone).length,
      },
      email: count('email'),
      sms: count('sms'),
      failed,
    };
  }

  /* ------------------------------------------------------------- send */

  async send(user: ClassSessionUser, id: string, dto: SendNoticeDto, ip: string) {
    const { notice, label } = await this.loadNotice(user, id);

    if (!dto.email && !dto.sms) {
      throw new BadRequestException('Choose email, SMS or both.');
    }

    if (dto.sms && !this.access.isStaffAdmin(user)) {
      throw new ForbiddenException('Only an Admin can send SMS.');
    }

    this.assertSendable(notice);
    throttle(`notice-send:${user.id}`, 10, 60 * 60_000);

    const people = await this.recipients(notice);
    const now = new Date();

    const result = {
      queued: { email: 0, sms: 0 },
      alreadySent: { email: 0, sms: 0 },
      noContact: { email: 0, sms: 0 },
    };

    const queue = async (person: Recipient, channel: DeliveryChannel, to: string | null) => {
      if (!to) {
        result.noContact[channel] += 1;
        return;
      }

      try {
        await this.db.noticeDeliveries().insertOne({
          noticeId: notice._id,
          batchId: notice.batchId,
          userId: person.userId,
          fullName: person.fullName,
          channel,
          to,
          status: 'queued',
          attempts: 0,
          queuedBy: user.id,
          createdAt: now,
          updatedAt: now,
        } as ClassNoticeDelivery);

        result.queued[channel] += 1;
      } catch (error) {
        if (!isDuplicate(error)) throw error;

        result.alreadySent[channel] += 1;
      }
    };

    for (const person of people) {
      if (dto.email) await queue(person, 'email', person.email);
      if (dto.sms) await queue(person, 'sms', person.phone);
    }

    await this.audit.record({
      action: 'notice.sent',
      ...this.audit.actor(user),
      targetType: 'notice',
      targetId: notice._id.toHexString(),
      targetLabel: `${notice.title} (${label})`,
      meta: { channels: [dto.email ? 'email' : '', dto.sms ? 'sms' : ''].filter(Boolean), ...result.queued },
      ip,
    });

    return result;
  }

  // Failed messages go back to the queue (a few attempts at most).
  async retry(user: ClassSessionUser, id: string, ip: string) {
    const { notice, label } = await this.loadNotice(user, id);

    const failed = await this.db
      .noticeDeliveries()
      .find({ noticeId: notice._id, status: 'failed', attempts: { $lt: MAX_DELIVERY_ATTEMPTS } })
      .limit(1000)
      .toArray();

    // A teacher can retry email only, like sending it.
    const allowed = failed.filter((r) => r.channel === 'email' || this.access.isStaffAdmin(user));

    let requeued = 0;

    for (const row of allowed) {
      const res = await this.db.noticeDeliveries().updateOne(
        { _id: row._id, status: 'failed' },
        { $set: { status: 'queued', updatedAt: new Date() }, $unset: { error: '' } },
      );

      if (res?.modifiedCount === 1) requeued += 1;
    }

    if (requeued) {
      await this.audit.record({
        action: 'notice.retried',
        ...this.audit.actor(user),
        targetType: 'notice',
        targetId: notice._id.toHexString(),
        targetLabel: `${notice.title} (${label})`,
        meta: { requeued },
        ip,
      });
    }

    return { requeued };
  }
}