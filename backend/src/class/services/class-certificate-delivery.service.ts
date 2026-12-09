// backend/src/class/services/class-certificate-delivery.service.ts
//
// Sends the "your certificate is ready" email and SMS for LMS certificates.
// Same idea as the Workshop-01 worker (queue + atomic claim + retry), with
// one difference: the email carries NO PDF. The student opens or downloads
// the PDF from the dashboard.

import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

import { classFrontendUrl } from '../config/class.constants';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassCertificate } from '../types/class-certificate.types';
import { certificateTitle, certificateVerifyUrl } from './class-certificates.service';

type Channel = 'email' | 'sms';

const STUCK_AFTER_MS = 10 * 60 * 1000;
const BATCH_SIZE = 25;
const SMS_ENDPOINT = 'https://api.zendsms.com/api/v1/send-sms';

const safe = (value: string | null | undefined): string =>
  String(value || '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

export function normalizeBdPhone(value: string): string {
  let number = String(value || '').replace(/[^\d+]/g, '');

  if (number.startsWith('+')) number = number.slice(1);
  if (number.startsWith('00880')) number = number.slice(2);
  if (number.startsWith('01') && number.length === 11) number = `88${number}`;
  if (/^1[3-9]\d{8}$/.test(number)) number = `880${number}`;

  if (!/^8801[3-9]\d{8}$/.test(number)) {
    throw new Error('Invalid Bangladesh mobile number');
  }

  return number;
}

@Injectable()
export class ClassCertificateDeliveryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ClassCertificateDeliveryService.name);
  private busy = false;
  private timer?: NodeJS.Timeout;

  constructor(private readonly db: ClassDatabaseService) {}

  onModuleInit() {
    // Set CLASS_CERT_WORKER=off on a server that must not send messages.
    if (process.env.CLASS_CERT_WORKER === 'off') return;

    this.timer = setInterval(() => void this.processQueue(), 8000);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  // One round of the queue. Safe to run on several servers at once: every
  // message is claimed atomically before it is sent.
  async processQueue() {
    if (this.busy) return { processed: 0 };

    this.busy = true;

    let processed = 0;

    try {
      await this.reclaimStuck();

      const batch = await this.db
        .certificates()
        .find({
          status: 'issued',
          $or: [{ emailStatus: 'queued' }, { smsStatus: 'queued' }],
        })
        .sort({ createdAt: 1 })
        .limit(BATCH_SIZE)
        .toArray();

      for (const cert of batch) {
        await this.run(cert, 'email');
        await this.run(cert, 'sms');
        processed += 1;
      }
    } catch (error) {
      this.logger.error(
        `Certificate queue error: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      this.busy = false;
    }

    return { processed };
  }

  // A worker that stopped in the middle leaves "sending" behind.
  private async reclaimStuck() {
    const expired = new Date(Date.now() - STUCK_AFTER_MS);

    for (const channel of ['email', 'sms'] as const) {
      const stuck = await this.db
        .certificates()
        .find({ [`${channel}Status`]: 'sending', [`${channel}StartedAt`]: { $lt: expired } })
        .limit(100)
        .toArray();

      for (const cert of stuck) {
        await this.db.certificates().updateOne(
          { _id: cert._id, [`${channel}Status`]: 'sending' },
          { $set: { [`${channel}Status`]: 'queued' } },
        );
      }
    }
  }

  private async run(cert: ClassCertificate, channel: Channel) {
    const status = `${channel}Status`;

    const claim = await this.db.certificates().updateOne(
      { _id: cert._id, status: 'issued', [status]: 'queued' },
      {
        $set: { [status]: 'sending', [`${channel}StartedAt`]: new Date() },
        $inc: { [`${channel}Attempts`]: 1 },
      },
    );

    if (claim?.modifiedCount !== 1) return;

    try {
      if (channel === 'email') await this.sendEmail(cert);
      else await this.sendSms(cert);

      await this.db.certificates().updateOne(
        { _id: cert._id, [status]: 'sending' },
        {
          $set: { [status]: 'sent', [`${channel}SentAt`]: new Date(), updatedAt: new Date() },
          $unset: { [`${channel}Error`]: '' },
        },
      );
    } catch (error) {
      const message = (error instanceof Error ? error.message : String(error)).slice(0, 500);

      this.logger.warn(`Certificate ${channel} for ${cert.certificateId} failed: ${message}`);

      await this.db.certificates().updateOne(
        { _id: cert._id, [status]: 'sending' },
        { $set: { [status]: 'failed', [`${channel}Error`]: message, updatedAt: new Date() } },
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

  protected async sendEmail(cert: ClassCertificate) {
    const transporter = this.createTransporter();

    const title = certificateTitle(cert);
    const dashboardUrl = `${classFrontendUrl()}/class/student`;
    const verifyUrl = certificateVerifyUrl(cert.certificateId);

    // Same look as the Workshop-01 certificate email, but no attachment.
    await transporter.sendMail({
      from: `"Research Ustad" <${process.env.CERT_FROM_EMAIL || process.env.SMTP_USER}>`,
      to: cert.email,
      subject: `Your Certificate of Completion — ${title}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:650px;margin:auto;color:#273244;font-size:15px;line-height:1.7">
          <h2 style="color:#1f47f5">Your Research Ustad Certificate</h2>
          <p>Dear <strong>${safe(cert.fullName)}</strong>,</p>
          <p>Congratulations on completing <strong>${safe(title)}</strong>!
             Your certificate is ready in your student dashboard. You can view it
             and download the PDF there at any time.</p>
          <div style="background:#f6f7fb;border:1px solid #e5e7eb;border-radius:12px;padding:18px">
            <p><strong>Name:</strong> ${safe(cert.fullName)}</p>
            <p><strong>Institute / University:</strong> ${safe(cert.universityName?.trim() || 'Not specified')}</p>
            <p><strong>Department:</strong> ${safe(cert.department?.trim() || 'Not specified')}</p>
            <p><strong>Certificate ID:</strong> ${safe(cert.certificateId)}</p>
            <p><strong>Course:</strong> ${safe(title)}</p>
            <p><strong>Date:</strong> ${safe(cert.completionDate)}</p>
          </div>
          <p style="text-align:center;margin:26px 0">
            <a href="${safe(dashboardUrl)}" style="background:#1f47f5;color:#fff;text-decoration:none;padding:13px 26px;border-radius:10px;font-weight:700;display:inline-block">Open my certificate</a>
          </p>
          <p>Certificate verification: <a href="${safe(verifyUrl)}">${safe(verifyUrl)}</a></p>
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

  protected async sendSms(cert: ClassCertificate) {
    const key = process.env.ZENDSMS_API_KEY;
    const sender = process.env.ZENDSMS_SENDER_ID;

    if (!key || !sender) throw new Error('ZendSMS configuration is missing');
    if (!cert.phone) throw new Error('No phone number');

    const phone = normalizeBdPhone(cert.phone);

    const message =
      `Dear ${cert.fullName},\n` +
      `Congratulations! Your certificate for ${certificateTitle(cert)} has been issued.\n` +
      `Certificate ID: ${cert.certificateId}\n` +
      `View and download it from your student dashboard: ${classFrontendUrl()}/class/student\n` +
      `Verify: ${certificateVerifyUrl(cert.certificateId)}\n` +
      `-Research Ustad`;

    const response = await fetch(SMS_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipient: phone,
        sender_id: sender,
        message,
        client_ref: `ru-cert-${cert.certificateId}`,
      }),
      signal: AbortSignal.timeout(15000),
    });

    const payload: any = await response.json().catch(() => ({}));

    if (!response.ok || payload?.success !== true) {
      throw new Error(payload?.message || 'ZendSMS did not accept the message');
    }
  }
}