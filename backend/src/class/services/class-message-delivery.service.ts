// backend/src/class/services/class-message-delivery.service.ts
//
// Background worker for notice emails and SMS. Same idea as the certificate
// worker: a queue, an atomic claim so two servers never send the same
// message, and a stuck-message reclaim.

import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

import { classFrontendUrl } from '../config/class.constants';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassNoticeDelivery } from '../types/class-community.types';
import { ClassNotice } from '../types/class-engage.types';

const STUCK_AFTER_MS = 10 * 60 * 1000;
const BATCH_SIZE = 40;
const SMS_ENDPOINT = 'https://api.zendsms.com/api/v1/send-sms';

const safe = (value: string | null | undefined): string =>
  String(value || '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

export function noticeSmsText(notice: Pick<ClassNotice, 'title' | 'body'>, name: string) {
  const body = notice.body.replace(/\s+/g, ' ').trim();
  const short = body.length > 220 ? `${body.slice(0, 219)}…` : body;

  return (
    `Dear ${name},\n` +
    `${notice.title}\n` +
    `${short}\n` +
    `Details: ${classFrontendUrl()}/class/student\n` +
    `-Research Ustad`
  );
}

@Injectable()
export class ClassMessageDeliveryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ClassMessageDeliveryService.name);
  private busy = false;
  private timer?: NodeJS.Timeout;
  private transporter?: ReturnType<typeof nodemailer.createTransport>;

  constructor(private readonly db: ClassDatabaseService) {}

  onModuleInit() {
    // Set CLASS_MESSAGE_WORKER=off on a server that must not send messages.
    if (process.env.CLASS_MESSAGE_WORKER === 'off') return;

    this.timer = setInterval(() => void this.processQueue(), 8000);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async processQueue() {
    if (this.busy) return { processed: 0 };

    this.busy = true;

    let processed = 0;

    try {
      await this.reclaimStuck();

      const rows = await this.db
        .noticeDeliveries()
        .find({ status: 'queued' })
        .sort({ createdAt: 1 })
        .limit(BATCH_SIZE)
        .toArray();

      const notices = new Map<string, ClassNotice | null>();

      for (const row of rows) {
        const key = row.noticeId.toHexString();

        if (!notices.has(key)) {
          notices.set(key, await this.db.notices().findOne({ _id: row.noticeId }));
        }

        await this.run(row, notices.get(key) ?? null);
        processed += 1;
      }
    } catch (error) {
      this.logger.error(
        `Notice delivery error: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      // A fresh SMTP connection for the next round.
      this.transporter = undefined;
      this.busy = false;
    }

    return { processed };
  }

  private async reclaimStuck() {
    const expired = new Date(Date.now() - STUCK_AFTER_MS);

    const stuck = await this.db
      .noticeDeliveries()
      .find({ status: 'sending', startedAt: { $lt: expired } })
      .limit(100)
      .toArray();

    for (const row of stuck) {
      await this.db
        .noticeDeliveries()
        .updateOne({ _id: row._id, status: 'sending' }, { $set: { status: 'queued' } });
    }
  }

  private async run(row: ClassNoticeDelivery, notice: ClassNotice | null) {
    const claim = await this.db.noticeDeliveries().updateOne(
      { _id: row._id, status: 'queued' },
      { $set: { status: 'sending', startedAt: new Date() }, $inc: { attempts: 1 } },
    );

    if (claim?.modifiedCount !== 1) return;

    try {
      // Deleted or unpublished after it was queued: do not send it.
      if (!notice) throw new Error('The notice was deleted');
      if (notice.status !== 'published') throw new Error('The notice was unpublished');

      if (row.channel === 'email') await this.sendEmail(row, notice);
      else await this.sendSms(row, notice);

      await this.db.noticeDeliveries().updateOne(
        { _id: row._id, status: 'sending' },
        { $set: { status: 'sent', sentAt: new Date(), updatedAt: new Date() }, $unset: { error: '' } },
      );
    } catch (error) {
      const message = (error instanceof Error ? error.message : String(error)).slice(0, 500);

      this.logger.warn(`Notice ${row.channel} to ${row.fullName} failed: ${message}`);

      await this.db.noticeDeliveries().updateOne(
        { _id: row._id, status: 'sending' },
        { $set: { status: 'failed', error: message, updatedAt: new Date() } },
      );
    }
  }

  /* -------------------------------------------------------------- email */

  protected createTransporter() {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const port = Number(process.env.SMTP_PORT || 465);

    if (!host || !user || !pass) throw new Error('Missing SMTP configuration');

    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  protected async sendEmail(row: ClassNoticeDelivery, notice: ClassNotice) {
    this.transporter ??= this.createTransporter();

    await this.transporter.sendMail({
      from: `"Research Ustad" <${
        process.env.NOTICE_FROM_EMAIL || process.env.CERT_FROM_EMAIL || process.env.SMTP_USER
      }>`,
      to: row.to,
      subject: `[Research Ustad] ${notice.title}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:650px;margin:auto;color:#273244;font-size:15px;line-height:1.7">
          <h2 style="color:#263D55;margin-bottom:4px">${safe(notice.title)}</h2>
          <p style="margin-top:0;color:#64748b;font-size:13px">Notice from Research Ustad</p>
          <p>Dear <strong>${safe(row.fullName)}</strong>,</p>
          <div style="background:#f6f8fb;border:1px solid #e2e8f0;border-radius:12px;padding:18px;white-space:pre-line">${safe(notice.body)}</div>
          <p style="text-align:center;margin:26px 0">
            <a href="${safe(classFrontendUrl())}/class/student" style="background:#3A5A78;color:#fff;text-decoration:none;padding:13px 26px;border-radius:10px;font-weight:700;display:inline-block">Open my dashboard</a>
          </p>
          <div>
            <p style="margin-top: 30px;">
              Regards,
              <br>
              <br>
              <img src="https://www.researchustad.org/logo.png" alt="Research Ustad" style="width: 101px; height: 101px; display: block; margin-bottom: 10px;" width="101" height="101">
              <b style="font-size: 16px; color: #222;">Research Ustad Team</b>
              <br>
              <br>
              <span style="color: rgb(85, 85, 85);">
                <span class="size" style="font-size:14px">
                  <b>Contact:</b>
                  <a href="https://www.researchustad.org" style="color: #1f47f5; text-decoration: none;">Research Ustad</a>
                </span>
              </span>
              <br>
              <span style="color: rgb(85, 85, 85);">
                <span class="size" style="font-size:14px">
                  <b>WhatsApp:</b>
                  <a href="https://wa.me/8801724653054" style="color: #25D366; text-decoration: none;">+880 1724-653054</a>
                </span>
              </span>
              <br>
              <span style="color: rgb(85, 85, 85);">
                <span class="size" style="font-size:14px">
                  <b>Email:</b>
                  <a href="mailto:info@researchustad.org" style="color: #1f47f5; text-decoration: none;">info@researchustad.org</a>
                </span>
              </span>
            </p>
          </div>
        </div>`,
    });
  }

  /* ---------------------------------------------------------------- sms */

  protected async sendSms(row: ClassNoticeDelivery, notice: ClassNotice) {
    const key = process.env.ZENDSMS_API_KEY;
    const sender = process.env.ZENDSMS_SENDER_ID;

    if (!key || !sender) throw new Error('ZendSMS configuration is missing');

    const response = await fetch(SMS_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipient: row.to,
        sender_id: sender,
        message: noticeSmsText(notice, row.fullName),
        client_ref: `ru-notice-${row._id.toHexString()}`,
      }),
      signal: AbortSignal.timeout(15000),
    });

    const payload: any = await response.json().catch(() => ({}));

    if (!response.ok || payload?.success !== true) {
      throw new Error(payload?.message || 'ZendSMS did not accept the message');
    }
  }
}