// backend/src/class/services/class-password.service.ts
//
// Change password (logged in) and forgot password (email code, all roles).

import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';
import * as bcrypt from 'bcrypt';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';

import { classJwtSecret } from '../config/class.constants';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassSessionUser } from '../types/class.types';
import { isStrongPassword } from '../utils/class-helpers';
import { throttle } from '../utils/rate-limit';
import { ClassAuditService } from './class-audit.service';
import { ClassAuthService } from './class-auth.service';
import { ClassMailService } from './class-mail.service';

const CODE_TTL_MS = 10 * 60 * 1000;
const CODE_RESEND_MS = 60 * 1000;
const CODE_MAX_ATTEMPTS = 5;
const CODE_MAX_SENDS_PER_HOUR = 5;

const GENERIC_REQUEST_MESSAGE =
  'If an account exists for this email or Student ID, a verification code has been sent to its email address.';

@Injectable()
export class ClassPasswordService {
  private readonly logger = new Logger(ClassPasswordService.name);

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly auth: ClassAuthService,
    private readonly mail: ClassMailService,
    private readonly audit: ClassAuditService,
  ) {}

  private hashCode(userId: string, code: string): string {
    return createHmac('sha256', classJwtSecret())
      .update(`reset:${userId}:${code}`)
      .digest('hex');
  }

  private assertNewPassword(next: string, confirm: string) {
    if (next !== confirm) {
      throw new BadRequestException('The passwords do not match.');
    }

    if (!isStrongPassword(next)) {
      throw new BadRequestException(
        'Use at least 8 characters with a letter and a number.',
      );
    }
  }

  /* --------------------------------------------------- change (logged in) */

  async changePassword(
    session: ClassSessionUser,
    currentPassword: string,
    newPassword: string,
    confirmPassword: string,
    ip: string,
    userAgent = '',
  ) {
    throttle(`class:change:${session.id}`, 10, 10 * 60 * 1000);

    const users = this.db.users();
    const user = await users.findOne({ _id: new ObjectId(session.id) });

    if (
      !user ||
      !(await bcrypt.compare(currentPassword, user.passwordHash))
    ) {
      throw new BadRequestException('Your current password is incorrect.');
    }

    this.assertNewPassword(newPassword, confirmPassword);

    if (newPassword === currentPassword) {
      throw new BadRequestException(
        'The new password must be different from the current one.',
      );
    }

    // tokenVersion + 1 signs out every other device.
    await users.updateOne(
      { _id: user._id },
      {
        $set: {
          passwordHash: await bcrypt.hash(newPassword, 12),
          mustChangePassword: false,
          tokenVersion: user.tokenVersion + 1,
          failedLogins: 0,
          updatedAt: new Date(),
        },
        $unset: { lockedUntil: '' },
      },
    );

    const updated = await users.findOne({ _id: user._id });

    await this.audit.record({
      action: 'auth.password_changed',
      ...this.audit.actor(session),
      targetType: 'user',
      targetId: session.id,
      targetLabel: user.email,
      ip,
    });

    return {
      // New cookie so this browser stays signed in.
      token: await this.auth.issueToken(updated!, ip, userAgent),
      user: this.auth.toSession(updated!),
    };
  }

  /* ----------------------------------------------------- forgot: step 1 */

  async requestReset(identifier: string, ip: string) {
    throttle(`class:forgot:${ip}`, 10, 10 * 60 * 1000);

    const user = await this.auth.findByIdentifier(identifier);

    // Same answer whether or not the account exists.
    if (!user || user.status !== 'active') {
      return { success: true, message: GENERIC_REQUEST_MESSAGE };
    }

    const resets = this.db.passwordResets();
    const existing = await resets.findOne({ userId: user._id });
    const now = Date.now();

    if (existing && now - existing.sentAt.getTime() < CODE_RESEND_MS) {
      return { success: true, message: GENERIC_REQUEST_MESSAGE };
    }

    const windowFresh =
      existing && now - existing.windowStart.getTime() < 60 * 60 * 1000;

    if (windowFresh && existing.sendCount >= CODE_MAX_SENDS_PER_HOUR) {
      return { success: true, message: GENERIC_REQUEST_MESSAGE };
    }

    const code = String(randomInt(0, 1000000)).padStart(6, '0');

    await resets.updateOne(
      { userId: user._id },
      {
        $set: {
          codeHash: this.hashCode(user._id.toHexString(), code),
          expiresAt: new Date(now + CODE_TTL_MS),
          attempts: 0,
          sentAt: new Date(now),
          windowStart: windowFresh ? existing.windowStart : new Date(now),
          sendCount: windowFresh ? existing.sendCount + 1 : 1,
        },
      },
      { upsert: true },
    );

    try {
      await this.mail.sendPasswordResetOtp(
        user.email,
        user.fullName,
        code,
      );
    } catch (error) {
      this.logger.error(
        `Reset email failed for ${user.email}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      await resets.deleteOne({ userId: user._id });
    }

    await this.audit.record({
      action: 'auth.reset_requested',
      actorName: user.fullName,
      actorRole: user.role,
      targetType: 'user',
      targetId: user._id.toHexString(),
      targetLabel: user.email,
      ip,
    });

    return { success: true, message: GENERIC_REQUEST_MESSAGE };
  }

  /* ----------------------------------------------------- forgot: step 2 */

  async resetPassword(
    identifier: string,
    code: string,
    newPassword: string,
    confirmPassword: string,
    ip: string,
  ) {
    throttle(`class:reset:${ip}`, 20, 10 * 60 * 1000);

    const invalid = new BadRequestException('Invalid or expired code.');

    const user = await this.auth.findByIdentifier(identifier);

    if (!user || user.status !== 'active') throw invalid;

    const resets = this.db.passwordResets();
    // One atomic step takes one attempt, so many parallel guesses cannot
    // slip past the limit.
    const record = await resets.findOneAndUpdate(
      {
        userId: user._id,
        expiresAt: { $gt: new Date() },
        attempts: { $lt: CODE_MAX_ATTEMPTS },
      },
      { $inc: { attempts: 1 } },
      { returnDocument: 'after' },
    );

    if (!record) {
      const used = await resets.findOne({ userId: user._id });

      if (used && used.expiresAt.getTime() >= Date.now() && used.attempts >= CODE_MAX_ATTEMPTS) {
        await resets.deleteOne({ userId: user._id });

        throw new HttpException(
          'Too many wrong attempts. Please request a new code.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      throw invalid;
    }

    const expected = Buffer.from(record.codeHash, 'hex');
    const actual = Buffer.from(
      this.hashCode(user._id.toHexString(), code),
      'hex',
    );

    const matches =
      expected.length === actual.length && timingSafeEqual(expected, actual);

    if (!matches) throw invalid;

    // The code is right: now check the new password.
    this.assertNewPassword(newPassword, confirmPassword);

    await this.db.users().updateOne(
      { _id: user._id },
      {
        $set: {
          passwordHash: await bcrypt.hash(newPassword, 12),
          mustChangePassword: false,
          tokenVersion: user.tokenVersion + 1,
          failedLogins: 0,
          updatedAt: new Date(),
        },
        $unset: { lockedUntil: '' },
      },
    );

    await resets.deleteOne({ userId: user._id });
    await this.db.loginSessions().deleteMany({ userId: user._id });

    await this.audit.record({
      action: 'auth.password_reset',
      actorName: user.fullName,
      actorRole: user.role,
      targetType: 'user',
      targetId: user._id.toHexString(),
      targetLabel: user.email,
      ip,
    });

    return {
      success: true,
      message: 'Your password has been reset. Please log in.',
    };
  }
}