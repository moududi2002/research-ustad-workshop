// backend/src/class/services/class-mail.service.ts

import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

import { classFrontendUrl } from '../config/class.constants';

@Injectable()
export class ClassMailService {
  // Same SMTP settings as the rest of the platform.
  private createTransporter() {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const port = Number(process.env.SMTP_PORT || 587);

    if (!host || !user || !pass) {
      throw new Error('SMTP configuration is missing');
    }

    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  private escape(value: string): string {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Common frame (navy header) for every message.
  private layout(title: string, body: string): string {
    return `
      <!doctype html>
      <html lang="en">
      <body style="margin:0;padding:35px 12px;background:#f3f5f9;font-family:Arial,Helvetica,sans-serif;color:#263247;">
        <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e9f0;">
          <div style="background:#263D55;padding:28px 30px;text-align:center;">
            <h1 style="margin:0;color:#fff;font-size:22px;">${this.escape(title)}</h1>
            <p style="margin:8px 0 0;color:#f0c9be;font-size:14px;">Research Ustad Learning Platform</p>
          </div>
          <div style="padding:30px;">${body}</div>
        </div>
      </body>
      </html>
    `;
  }

  private codeBox(code: string): string {
    return `
      <div style="text-align:center;margin:26px 0;">
        <span style="display:inline-block;background:#f5f8fb;border:1px solid #e2e8f0;border-radius:10px;padding:16px 28px;font-size:32px;font-weight:700;letter-spacing:8px;color:#263D55;">
          ${this.escape(code)}
        </span>
      </div>
    `;
  }

  private async send(to: string, subject: string, html: string) {
    await this.createTransporter().sendMail({
      from: `"Research Ustad" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
  }

  async sendStudentOtp(to: string, name: string, code: string) {
    const html = this.layout(
      'Verify your email',
      `
        <p style="font-size:16px;line-height:26px;">Dear <strong>${this.escape(name)}</strong>,</p>
        <p style="font-size:15px;line-height:26px;">
          Use this code to create your student account. It expires in 10 minutes.
        </p>
        ${this.codeBox(code)}
        <p style="font-size:13px;line-height:22px;color:#64748b;">
          If you did not request this code, you can safely ignore this email.
          Never share this code with anyone.
        </p>
      `,
    );

    await this.send(to, 'Your Research Ustad verification code', html);
  }

  async sendPasswordResetOtp(to: string, name: string, code: string) {
    const html = this.layout(
      'Reset your password',
      `
        <p style="font-size:16px;line-height:26px;">Dear <strong>${this.escape(name)}</strong>,</p>
        <p style="font-size:15px;line-height:26px;">
          Use this code to reset your password. It expires in 10 minutes.
        </p>
        ${this.codeBox(code)}
        <p style="font-size:13px;line-height:22px;color:#64748b;">
          If you did not ask to reset your password, ignore this email. Your
          password will not change. Never share this code with anyone.
        </p>
      `,
    );

    await this.send(to, 'Your Research Ustad password reset code', html);
  }

  // Code to confirm a new account email (after an Admin approved the change).
  async sendEmailChangeCode(to: string, name: string, code: string) {
    const html = this.layout(
      'Confirm your new email',
      `
        <p style="font-size:16px;line-height:26px;">Dear <strong>${this.escape(name)}</strong>,</p>
        <p style="font-size:15px;line-height:26px;">
          Your request to use this address for your Research Ustad account was approved.
          Enter this code in your profile to finish. It expires in 30 minutes.
        </p>
        ${this.codeBox(code)}
        <p style="font-size:13px;line-height:22px;color:#64748b;">
          If you did not ask for this, ignore this email. Never share this code with anyone.
        </p>
      `,
    );

    await this.send(to, 'Confirm your new Research Ustad email', html);
  }

  // Sent to the OLD address after the change, so the owner notices.
  async sendEmailChanged(to: string, name: string, newEmail: string) {
    const html = this.layout(
      'Your account email was changed',
      `
        <p style="font-size:16px;line-height:26px;">Dear <strong>${this.escape(name)}</strong>,</p>
        <p style="font-size:15px;line-height:26px;">
          The email of your Research Ustad account is now <strong>${this.escape(newEmail)}</strong>.
          From now on, log in and receive messages with that address.
        </p>
        <p style="font-size:13px;line-height:22px;color:#64748b;">
          If you did not make this change, contact Research Ustad right away.
        </p>
      `,
    );

    await this.send(to, 'Your Research Ustad account email was changed', html);
  }

  // Sent when a Super Admin creates an account or resets a password.
  async sendTemporaryPassword(
    to: string,
    name: string,
    temporaryPassword: string,
    kind: 'created' | 'reset',
    roleLabel: string,
  ) {
    const intro =
      kind === 'created'
        ? `An account has been created for you as <strong>${this.escape(roleLabel)}</strong>.`
        : 'Your password has been reset by an administrator.';

    const html = this.layout(
      kind === 'created' ? 'Your account is ready' : 'Your password was reset',
      `
        <p style="font-size:16px;line-height:26px;">Dear <strong>${this.escape(name)}</strong>,</p>
        <p style="font-size:15px;line-height:26px;">${intro}</p>

        <div style="background:#f5f8fb;border:1px solid #e2e8f0;border-radius:10px;padding:18px 20px;margin:22px 0;font-size:14px;line-height:28px;">
          <div><strong>Login:</strong> <a href="${classFrontendUrl()}/login">${classFrontendUrl()}/login</a></div>
          <div><strong>Email:</strong> ${this.escape(to)}</div>
          <div><strong>Temporary password:</strong>
            <span style="font-family:monospace;font-size:16px;font-weight:700;color:#263D55;">${this.escape(temporaryPassword)}</span>
          </div>
        </div>

        <p style="font-size:14px;line-height:24px;">
          You will be asked to choose a new password the first time you log in.
        </p>
        <p style="font-size:13px;line-height:22px;color:#64748b;">
          Do not share this password with anyone.
        </p>
      `,
    );

    await this.send(
      to,
      kind === 'created'
        ? 'Your Research Ustad account'
        : 'Your Research Ustad password was reset',
      html,
    );
  }
}