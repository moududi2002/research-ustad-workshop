// backend/src/class/services/class-student-registration.service.ts

import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ObjectId } from 'mongodb';
import * as bcrypt from 'bcrypt';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';

import { BATCH_01_COURSE_ID } from '../../course/batch-01/config/batch-01.defaults';
import { classJwtSecret } from '../config/class.constants';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassUser } from '../types/class.types';
import {
  isStrongPassword,
  maskEmail,
  normalizeStudentId,
} from '../utils/class-helpers';
import { throttle } from '../utils/rate-limit';
import { ClassAuditService } from './class-audit.service';
import { ClassMailService } from './class-mail.service';

import { ClassEnrollmentsService } from './class-enrollments.service';

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_SENDS_PER_HOUR = 5;

@Injectable()
export class ClassStudentRegistrationService {
  private readonly logger = new Logger(
    ClassStudentRegistrationService.name,
  );

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly jwt: JwtService,
    private readonly mail: ClassMailService,
    private readonly audit: ClassAuditService,
    private readonly audit: ClassAuditService,
    private readonly enrollments: ClassEnrollmentsService,
  ) {}


  private hashCode(studentId: string, code: string): string {
    return createHmac('sha256', classJwtSecret())
      .update(`${studentId}:${code}`)
      .digest('hex');
  }

  // A student record = a CONFIRMED Batch-01 enrollment.
  private async findEnrollment(studentId: string) {
    const enrollment = await this.db.batchRegistrations().findOne({
      courseId: BATCH_01_COURSE_ID,
      registrationId: studentId,
      status: 'confirmed',
    });

    if (!enrollment) {
      throw new NotFoundException(
        'No confirmed enrollment was found for this Student ID.',
      );
    }

    return enrollment;
  }

  private async assertNoAccount(studentId: string, email: string) {
    const users = this.db.users();

    if (await users.findOne({ studentId })) {
      throw new ConflictException(
        'An account already exists for this Student ID. Please log in.',
      );
    }

    if (
      await users.findOne({ emailNormalized: String(email).toLowerCase() })
    ) {
      throw new ConflictException(
        'This email is already used by another account. Please contact support.',
      );
    }
  }

  /* ---------------------------------------------------------- step 1 */

  async lookup(studentIdInput: string, ip: string) {
    throttle(`class:lookup:${ip}`, 30, 10 * 60 * 1000);

    const studentId = normalizeStudentId(studentIdInput);
    const enrollment = await this.findEnrollment(studentId);

    await this.assertNoAccount(studentId, enrollment.email);

    return {
      studentId,
      maskedEmail: maskEmail(enrollment.email),
    };
  }

  /* ---------------------------------------------------------- step 2 */

  async sendOtp(studentIdInput: string, ip: string) {
    throttle(`class:otp:${ip}`, 10, 10 * 60 * 1000);

    const studentId = normalizeStudentId(studentIdInput);
    const enrollment = await this.findEnrollment(studentId);

    await this.assertNoAccount(studentId, enrollment.email);

    const otps = this.db.otps();
    const existing = await otps.findOne({ studentId });
    const now = Date.now();

    if (existing && now - existing.sentAt.getTime() < OTP_RESEND_MS) {
      const seconds = Math.ceil(
        (OTP_RESEND_MS - (now - existing.sentAt.getTime())) / 1000,
      );

      throw new HttpException(
        `Please wait ${seconds} seconds before requesting another code.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const windowFresh =
      existing && now - existing.windowStart.getTime() < 60 * 60 * 1000;

    if (windowFresh && existing.sendCount >= OTP_MAX_SENDS_PER_HOUR) {
      throw new HttpException(
        'Too many codes requested. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = String(randomInt(0, 1000000)).padStart(6, '0');

    await otps.updateOne(
      { studentId },
      {
        $set: {
          codeHash: this.hashCode(studentId, code),
          expiresAt: new Date(now + OTP_TTL_MS),
          attempts: 0,
          sentAt: new Date(now),
          windowStart: windowFresh
            ? existing.windowStart
            : new Date(now),
          sendCount: windowFresh ? existing.sendCount + 1 : 1,
        },
      },
      { upsert: true },
    );

    try {
      await this.mail.sendStudentOtp(
        enrollment.email,
        enrollment.fullName,
        code,
      );
    } catch (error) {
      this.logger.error(
        `OTP email failed for ${studentId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      await otps.deleteOne({ studentId });

      throw new BadGatewayException(
        'We could not send the verification email. Please try again.',
      );
    }

    // Join batches that have auto-enroll turned on (never fails the signup).
    if (insertedId) {
      await this.enrollments.autoEnrollNewStudent(insertedId);
    }

    return {
      success: true,
      maskedEmail: maskEmail(enrollment.email),
      expiresInSeconds: OTP_TTL_MS / 1000,
    };
  }

  /* ---------------------------------------------------------- step 3 */

  async verifyOtp(studentIdInput: string, code: string, ip: string) {
    throttle(`class:verify:${ip}`, 20, 10 * 60 * 1000);

    const studentId = normalizeStudentId(studentIdInput);
    const otps = this.db.otps();
    const record = await otps.findOne({ studentId });

    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException(
        'The code has expired. Please request a new one.',
      );
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await otps.deleteOne({ studentId });

      throw new HttpException(
        'Too many wrong attempts. Please request a new code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const expected = Buffer.from(record.codeHash, 'hex');
    const actual = Buffer.from(this.hashCode(studentId, code), 'hex');

    const matches =
      expected.length === actual.length &&
      timingSafeEqual(expected, actual);

    if (!matches) {
      await otps.updateOne({ studentId }, { $inc: { attempts: 1 } });

      const left = OTP_MAX_ATTEMPTS - record.attempts - 1;

      throw new BadRequestException(
        left > 0
          ? `Incorrect code. ${left} attempt(s) left.`
          : 'Incorrect code. Please request a new one.',
      );
    }

    await otps.deleteOne({ studentId });

    const enrollment = await this.findEnrollment(studentId);

    await this.assertNoAccount(studentId, enrollment.email);

    const verificationToken = await this.jwt.signAsync(
      {
        typ: 'class_reg',
        sub: studentId,
        rid: String(enrollment._id),
      },
      { secret: classJwtSecret(), expiresIn: 15 * 60 },
    );

    return {
      verificationToken,
      profile: {
        studentId,
        fullName: enrollment.fullName,
        email: enrollment.email,
        phone: enrollment.whatsapp,
        university: enrollment.universityName,
        department: enrollment.department,
        academicStatus: enrollment.academicStatus,
        course: 'Research Foundation Course-2026',
        batch: 'Batch-01',
      },
    };
  }

  /* ---------------------------------------------------------- step 4 */

  async register(
    verificationToken: string,
    password: string,
    confirmPassword: string,
    ip = '',
  ) {
    let payload: { typ: string; sub: string; rid: string };

    try {
      payload = await this.jwt.verifyAsync(verificationToken, {
        secret: classJwtSecret(),
      });
    } catch {
      throw new UnauthorizedException(
        'Your verification expired. Please start again.',
      );
    }

    if (payload.typ !== 'class_reg' || !ObjectId.isValid(payload.rid)) {
      throw new UnauthorizedException(
        'Your verification expired. Please start again.',
      );
    }

    if (password !== confirmPassword) {
      throw new BadRequestException('The passwords do not match.');
    }

    if (!isStrongPassword(password)) {
      throw new BadRequestException(
        'Use at least 8 characters with a letter and a number.',
      );
    }

    const studentId = payload.sub;
    const enrollment = await this.findEnrollment(studentId);

    await this.assertNoAccount(studentId, enrollment.email);

    const now = new Date();
    let insertedId: ObjectId | undefined;

    try {
      const result = await this.db.users().insertOne({
        role: 'student',
        fullName: enrollment.fullName,
        email: enrollment.email,
        emailNormalized: String(enrollment.email).toLowerCase(),
        phone: enrollment.whatsapp,
        studentId,
        batchRegistrationId: enrollment._id,
        passwordHash: await bcrypt.hash(password, 12),
        status: 'active',
        tokenVersion: 0,
        failedLogins: 0,
        createdAt: now,
        updatedAt: now,
      } as ClassUser);

      insertedId = result.insertedId;
    } catch (error: any) {
      // Unique indexes: one account per Student ID / email.
      if (error?.code === 11000) {
        throw new ConflictException(
          'An account already exists for this Student ID.',
        );
      }

      throw error;
    }

    await this.audit.record({
      action: 'student.registered',
      actorName: enrollment.fullName,
      actorRole: 'student',
      targetType: 'user',
      targetId: insertedId ? String(insertedId) : undefined,
      targetLabel: studentId,
      ip,
    });

    return {
      success: true,
      message: 'Your account has been created. Please log in.',
    };
  }
}