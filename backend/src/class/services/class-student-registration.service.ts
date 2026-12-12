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

import { programOf } from '../config/class-programs.config';
import { classJwtSecret } from '../config/class.constants';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassStudentRecord } from '../types/class-student-registry.types';
import { ClassUser } from '../types/class.types';
import { isStrongPassword, maskEmail } from '../utils/class-helpers';
import { throttle } from '../utils/rate-limit';
import { ClassAuditService } from './class-audit.service';
import { ClassEnrollmentsService } from './class-enrollments.service';
import { ClassMailService } from './class-mail.service';
import { ClassProgramsService } from './class-programs.service';
import { ClassStudentRegistryService } from './class-student-registry.service';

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
    private readonly enrollments: ClassEnrollmentsService,
    private readonly registry: ClassStudentRegistryService,
    private readonly programs: ClassProgramsService,
  ) {}

  private hashCode(studentId: string, code: string): string {
    return createHmac('sha256', classJwtSecret())
      .update(`${studentId}:${code}`)
      .digest('hex');
  }

  // A student = a person in the registry: registered for the workshop, or a
  // CONFIRMED Batch-01 enrollment. Both the unified ID (RU-2412-0001) and the
  // older registration IDs (RU-WS01-0001, RU-RFC01-0001) are accepted.
  private async findStudent(input: string): Promise<ClassStudentRecord> {
    let record = await this.registry.find(input);

    if (!record) {
      // A registration made a minute ago may not have an ID yet.
      try {
        await this.registry.syncIfStale(30_000);
      } catch (error) {
        this.logger.warn(
          `Student ID sync failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }

      record = await this.registry.find(input);
    }

    if (!record) {
      throw new NotFoundException(
        'No registration was found for this Student ID.',
      );
    }

    return record;
  }

  private async assertNoAccount(record: ClassStudentRecord) {
    const users = this.db.users();
    const ids = [record.studentId, ...(record.aliases ?? [])];

    if (
      await users.findOne({
        $or: [{ studentId: { $in: ids } }, { legacyStudentIds: { $in: ids } }],
      })
    ) {
      throw new ConflictException(
        'An account already exists for this Student ID. Please log in.',
      );
    }

    if (await users.findOne({ emailNormalized: record.emailNormalized })) {
      throw new ConflictException(
        'This email is already used by another account. Please contact support.',
      );
    }
  }

  private programTitles(
    student: ClassStudentRecord,
    field: 'title' | 'shortTitle',
  ): string {
    return student.programs
      .map((p) => programOf(p.key)?.[field])
      .filter(Boolean)
      .join(' + ');
  }

  /* ---------------------------------------------------------- step 1 */

  async lookup(studentIdInput: string, ip: string) {
    throttle(`class:lookup:${ip}`, 30, 10 * 60 * 1000);

    const record = await this.findStudent(studentIdInput);

    await this.assertNoAccount(record);

    return {
      studentId: record.studentId,
      maskedEmail: maskEmail(record.email),
    };
  }

  /* ---------------------------------------------------------- step 2 */

  async sendOtp(studentIdInput: string, ip: string) {
    throttle(`class:otp:${ip}`, 10, 10 * 60 * 1000);

    const record = await this.findStudent(studentIdInput);
    const studentId = record.studentId;

    await this.assertNoAccount(record);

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
      await this.mail.sendStudentOtp(record.email, record.fullName, code);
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

    return {
      success: true,
      maskedEmail: maskEmail(record.email),
      expiresInSeconds: OTP_TTL_MS / 1000,
    };
  }

  /* ---------------------------------------------------------- step 3 */

  async verifyOtp(studentIdInput: string, code: string, ip: string) {
    throttle(`class:verify:${ip}`, 20, 10 * 60 * 1000);

    // The code was sent for the unified ID, so an older ID is mapped first.
    const student = await this.findStudent(studentIdInput);
    const studentId = student.studentId;
    const otps = this.db.otps();
    // One atomic step takes one attempt, so many parallel guesses cannot
    // slip past the limit.
    const record = await otps.findOneAndUpdate(
      {
        studentId,
        expiresAt: { $gt: new Date() },
        attempts: { $lt: OTP_MAX_ATTEMPTS },
      },
      { $inc: { attempts: 1 } },
      { returnDocument: 'after' },
    );

    if (!record) {
      const used = await otps.findOne({ studentId });

      if (used && used.expiresAt.getTime() >= Date.now() && used.attempts >= OTP_MAX_ATTEMPTS) {
        await otps.deleteOne({ studentId });

        throw new HttpException(
          'Too many wrong attempts. Please request a new code.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      throw new BadRequestException(
        'The code has expired. Please request a new one.',
      );
    }

    const expected = Buffer.from(record.codeHash, 'hex');
    const actual = Buffer.from(this.hashCode(studentId, code), 'hex');

    const matches =
      expected.length === actual.length &&
      timingSafeEqual(expected, actual);

    if (!matches) {
      // The attempt was already counted above.
      const left = OTP_MAX_ATTEMPTS - record.attempts;

      throw new BadRequestException(
        left > 0
          ? `Incorrect code. ${left} attempt(s) left.`
          : 'Incorrect code. Please request a new one.',
      );
    }

    await otps.deleteOne({ studentId });

    await this.assertNoAccount(student);

    const verificationToken = await this.jwt.signAsync(
      {
        typ: 'class_reg',
        sub: studentId,
        rid: String(student._id),
      },
      { secret: classJwtSecret(), expiresIn: 15 * 60 },
    );

    return {
      verificationToken,
      profile: {
        studentId,
        fullName: student.fullName,
        email: student.email,
        phone: student.phone,
        university: student.university,
        department: student.department,
        academicStatus: student.academicStatus,
        // Everything registered under this email.
        course: this.programTitles(student, 'title'),
        batch: this.programTitles(student, 'shortTitle'),
        programs: student.programs
          .map((p) => programOf(p.key))
          .filter(Boolean)
          .map((p) => ({ key: p!.key, title: p!.title, shortTitle: p!.shortTitle })),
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

    const student = await this.findStudent(payload.sub);
    const studentId = student.studentId;

    await this.assertNoAccount(student);

    // Keeps the payment / receipt link of a confirmed Batch-01 student.
    const course = student.programs.find((p) => p.key === 'rfc-2026');

    const now = new Date();
    let insertedId: ObjectId | undefined;

    try {
      const result = await this.db.users().insertOne({
        role: 'student',
        fullName: student.fullName,
        email: student.email,
        emailNormalized: student.emailNormalized,
        ...(student.phone ? { phone: student.phone } : {}),
        studentId,
        legacyStudentIds: student.aliases ?? [],
        ...(course?.refId && ObjectId.isValid(course.refId)
          ? { batchRegistrationId: new ObjectId(course.refId) }
          : {}),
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
      actorName: student.fullName,
      actorRole: 'student',
      targetType: 'user',
      targetId: insertedId ? String(insertedId) : undefined,
      targetLabel: studentId,
      ip,
    });

    // Join the batches of the programs registered under this email, and
    // batches with auto-enroll turned on (never fails the signup).
    if (insertedId) {
      await this.programs.reconcileUser(insertedId);
      await this.enrollments.autoEnrollNewStudent(insertedId);
    }

    return {
      success: true,
      message: 'Your account has been created. Please log in.',
    };
  }
}