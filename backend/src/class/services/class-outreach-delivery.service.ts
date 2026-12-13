// backend/src/class/services/class-outreach-delivery.service.ts
//
// Background sender for Mail & SMS. Same idea as the notice worker: rows
// wait in a queue, each is claimed atomically (two servers never send the
// same row), and a row stuck in "sending" is put back after 10 minutes.
//
// Speed limits (per server), so the mail server does not block us:
//   OUTREACH_EMAILS_PER_MINUTE  (default 40)
//   OUTREACH_SMS_PER_MINUTE     (default 100)
// CLASS_MESSAGE_WORKER=off stops this worker too.

import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ObjectId } from 'mongodb';
import * as nodemailer from 'nodemailer';

import { ClassDatabaseService } from '../database/class-database.service';
import {
  ClassOutreachCampaign,
  ClassOutreachDelivery,
  OutreachChannel,
} from '../types/class-outreach.types';
import { emailFrame, fillVariables, htmlToText } from '../utils/outreach-render';

const TICK_MS = 5000;
const STUCK_AFTER_MS = 10 * 60 * 1000;
const SMS_ENDPOINT = 'https://api.zendsms.com/api/v1/send-sms';

const perMinute = (name: string, fallback: number) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? Math.min(value, 600) : fallback;
};

const errorText = (error: unknown) =>
  (error instanceof Error ? error.message : String(error)).slice(0, 400);

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

// One person's copy of an email campaign.
export function renderCampaignEmail(
  message: Pick<ClassOutreachCampaign, 'subject' | 'preheader' | 'body' | 'cta'>,
  vars: ClassOutreachDelivery['vars'],
): RenderedEmail {
  const subject = fillVariables(message.subject || '', vars, false).replace(/\s+/g, ' ').trim();
  const bodyHtml = fillVariables(message.body, vars, true);
  const cta = message.cta
    ? { label: fillVariables(message.cta.label, vars, false), url: fillVariables(message.cta.url, vars, false) }
    : null;

  const html = emailFrame({
    subject,
    preheader: message.preheader ? fillVariables(message.preheader, vars, false) : undefined,
    bodyHtml,
    cta,
  });

  const text = `${htmlToText(bodyHtml)}${cta ? `\n\n${cta.label}: ${cta.url}` : ''}\n\n— Research Ustad Team`;

  return { subject, html, text };
}

export function renderCampaignSms(body: string, vars: ClassOutreachDelivery['vars']) {
  return fillVariables(body, vars, false).trim();
}

@Injectable()
export class ClassOutreachDeliveryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ClassOutreachDeliveryService.name);
  private busy = false;
  private timer?: NodeJS.Timeout;
  private transporter?: ReturnType<typeof nodemailer.createTransport>;

  constructor(private readonly db: ClassDatabaseService) {}

  onModuleInit() {
    if (process.env.CLASS_MESSAGE_WORKER === 'off') return;

    this.timer = setInterval(() => void this.tick(), TICK_MS);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
    this.transporter?.close?.();
  }

  /* ---------------------------------------------------------------- loop */

  async tick() {
    if (this.busy) return { processed: 0 };
    this.busy = true;

    let processed = 0;
    const touched = new Set<string>();

    try {
      const now = new Date();

      await this.reclaimStuck(touched);

      // Scheduled campaigns whose time has come.
      await this.db
        .outreachCampaigns()
        .updateMany({ status: 'scheduled', sendAt: { $lte: now } }, { $set: { status: 'sending', updatedAt: now } });

      const budgets: [OutreachChannel, number][] = [
        ['email', Math.max(1, Math.round((perMinute('OUTREACH_EMAILS_PER_MINUTE', 40) * TICK_MS) / 60000))],
        ['sms', Math.max(1, Math.round((perMinute('OUTREACH_SMS_PER_MINUTE', 100) * TICK_MS) / 60000))],
      ];

      for (const [channel, limit] of budgets) {
        const rows = await this.db
          .outreachDeliveries()
          .find({ channel, status: 'queued', notBefore: { $lte: now } })
          .sort({ notBefore: 1, createdAt: 1 })
          .limit(limit)
          .toArray();

        const campaigns = new Map<string, ClassOutreachCampaign | null>();

        for (const row of rows) {
          const key = row.campaignId.toHexString();

          if (!campaigns.has(key)) {
            campaigns.set(key, await this.db.outreachCampaigns().findOne({ _id: row.campaignId }));
          }

          await this.run(row, campaigns.get(key) ?? null);
          touched.add(key);
          processed += 1;
        }
      }
    } catch (error) {
      this.logger.error(`Outreach delivery error: ${errorText(error)}`);
    } finally {
      for (const id of touched) await this.refresh(new ObjectId(id)).catch(() => undefined);
      this.busy = false;
    }

    return { processed };
  }

  private async reclaimStuck(touched: Set<string>) {
    const expired = new Date(Date.now() - STUCK_AFTER_MS);

    const stuck = await this.db
      .outreachDeliveries()
      .find({ status: 'sending', startedAt: { $lt: expired } })
      .limit(200)
      .toArray();

    for (const row of stuck) {
      await this.db
        .outreachDeliveries()
        .updateOne({ _id: row._id, status: 'sending' }, { $set: { status: 'queued', updatedAt: new Date() } });
      touched.add(row.campaignId.toHexString());
    }
  }

  private async run(row: ClassOutreachDelivery, campaign: ClassOutreachCampaign | null) {
    const claim = await this.db.outreachDeliveries().updateOne(
      { _id: row._id, status: 'queued' },
      { $set: { status: 'sending', startedAt: new Date(), updatedAt: new Date() }, $inc: { attempts: 1 } },
    );

    if (claim?.modifiedCount !== 1) return;

    try {
      if (!campaign) throw new Error('The campaign was deleted');
      if (campaign.status === 'cancelled') throw new Error('Cancelled');

      if (row.channel === 'email') {
        const mail = renderCampaignEmail(campaign, row.vars);
        await this.sendEmail(row.to, mail);
      } else {
        await this.sendSms(row.to, renderCampaignSms(campaign.body, row.vars), `ru-out-${row._id.toHexString()}`);
      }

      await this.db.outreachDeliveries().updateOne(
        { _id: row._id, status: 'sending' },
        { $set: { status: 'sent', sentAt: new Date(), updatedAt: new Date() }, $unset: { error: '' } },
      );
    } catch (error) {
      const message = errorText(error);
      this.logger.warn(`Outreach ${row.channel} to ${row.to} failed: ${message}`);

      await this.db.outreachDeliveries().updateOne(
        { _id: row._id, status: 'sending' },
        { $set: { status: message === 'Cancelled' ? 'cancelled' : 'failed', error: message, updatedAt: new Date() } },
      );
    }
  }

  // Counts and status of a campaign, worked out again from its rows.
  async refresh(campaignId: ObjectId) {
    const campaign = await this.db.outreachCampaigns().findOne({ _id: campaignId });
    if (!campaign) return null;

    const groups = await this.db
      .outreachDeliveries()
      .aggregate<{ _id: string; n: number }>([
        { $match: { campaignId } },
        { $group: { _id: '$status', n: { $sum: 1 } } },
      ])
      .toArray();

    const count = (status: string) => groups.find((g) => g._id === status)?.n ?? 0;
    const pending = count('queued') + count('sending');
    const now = new Date();

    let status = campaign.status;
    if (pending > 0) {
      if (campaign.status !== 'cancelled') status = campaign.sendAt > now ? 'scheduled' : 'sending';
    } else {
      status = count('cancelled') > 0 ? 'cancelled' : 'done';
    }

    const set: Partial<ClassOutreachCampaign> = {
      sent: count('sent'),
      failed: count('failed'),
      skipped: count('skipped'),
      cancelled: count('cancelled'),
      status,
      updatedAt: now,
    };
    if (pending === 0 && !campaign.finishedAt) set.finishedAt = now;

    await this.db.outreachCampaigns().updateOne({ _id: campaignId }, { $set: set });
    return { ...campaign, ...set };
  }

  /* ----------------------------------------------------------- senders */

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
      pool: true,
      maxConnections: 2,
    });
  }

  fromAddress() {
    return (
      process.env.OUTREACH_FROM_EMAIL ||
      process.env.NOTICE_FROM_EMAIL ||
      process.env.CERT_FROM_EMAIL ||
      process.env.SMTP_USER ||
      ''
    );
  }

  async sendEmail(to: string, mail: RenderedEmail) {
    this.transporter ??= this.createTransporter();

    await this.transporter.sendMail({
      from: `"Research Ustad" <${this.fromAddress()}>`,
      to,
      replyTo: process.env.OUTREACH_REPLY_TO || undefined,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });
  }

  async sendSms(to: string, message: string, reference: string) {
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
      body: JSON.stringify({ recipient: to, sender_id: sender, message, client_ref: reference }),
      signal: AbortSignal.timeout(15000),
    });

    const payload: any = await response.json().catch(() => ({}));

    if (!response.ok || payload?.success !== true) {
      throw new Error(payload?.message || `ZendSMS did not accept the message (HTTP ${response.status})`);
    }
  }
}
