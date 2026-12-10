// backend/src/class/services/class-auth.service.ts

import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ObjectId } from 'mongodb';
import * as bcrypt from 'bcrypt';

import {
  CLASS_SESSION_SECONDS,
  classJwtSecret,
} from '../config/class.constants';
import { effectivePermissions } from '../config/class.permissions';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassSessionUser, ClassUser } from '../types/class.types';
import { normalizeStudentId } from '../utils/class-helpers';
import { ClassAuditService } from './class-audit.service';

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;

@Injectable()
export class ClassAuthService {
  // Compared against when the account does not exist, so response time
  // does not reveal which identifiers are registered.
  private dummyHash?: string;

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly jwt: JwtService,
    private readonly audit: ClassAuditService,
  ) {}

  toSession(user: ClassUser): ClassSessionUser {
    return {
      id: user._id.toHexString(),
      role: user.role,
      fullName: user.fullName,
      email: user.email,
      studentId: user.studentId,
      permissions: effectivePermissions(user),
      mustChangePassword: user.mustChangePassword === true,
    };
  }

  // Also used after a password change to keep the current session alive.
  signToken(user: ClassUser): Promise<string> {
    return this.jwt.signAsync(
      {
        sub: user._id.toHexString(),
        typ: 'class',
        role: user.role,
        tv: user.tokenVersion,
      },
      {
        secret: classJwtSecret(),
        expiresIn: CLASS_SESSION_SECONDS,
      },
    );
  }

  // Email or Student ID -> user.
  async findByIdentifier(identifierInput: string): Promise<ClassUser | null> {
    const identifier = String(identifierInput || '').trim();

    if (identifier.includes('@')) {
      return this.db
        .users()
        .findOne({ emailNormalized: identifier.toLowerCase() });
    }

    // The unified ID (RU-2412-0001) or an older registration ID.
    const id = normalizeStudentId(identifier);

    return this.db
      .users()
      .findOne({ $or: [{ studentId: id }, { legacyStudentIds: id }] });
  }

  async login(identifierInput: string, password: string, ip = '') {
    const user = await this.findByIdentifier(identifierInput);
    const users = this.db.users();

    const invalid = new UnauthorizedException(
      'Invalid email / Student ID or password.',
    );

    if (!user) {
      if (!this.dummyHash) {
        this.dummyHash = await bcrypt.hash('not-a-real-password', 12);
      }

      await bcrypt.compare(password, this.dummyHash);
      throw invalid;
    }

    const target = {
      targetType: 'user',
      targetId: user._id.toHexString(),
      targetLabel: user.email,
    };

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutes = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 60000,
      );

      throw new HttpException(
        `Too many failed attempts. Try again in ${minutes} minute(s).`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const matches = await bcrypt.compare(password, user.passwordHash);

    if (!matches) {
      const failed = (user.failedLogins || 0) + 1;
      const lock = failed >= MAX_FAILED_LOGINS;

      await users.updateOne(
        { _id: user._id },
        lock
          ? {
              $set: {
                failedLogins: 0,
                lockedUntil: new Date(
                  Date.now() + LOCK_MINUTES * 60000,
                ),
              },
            }
          : { $set: { failedLogins: failed } },
      );

      await this.audit.record({
        action: lock ? 'auth.locked' : 'auth.login_failed',
        actorName: user.fullName,
        actorRole: user.role,
        ...target,
        ip,
      });

      throw invalid;
    }

    if (user.status !== 'active') {
      throw new ForbiddenException('Your account is deactivated.');
    }

    await users.updateOne(
      { _id: user._id },
      {
        $set: {
          failedLogins: 0,
          lastLoginAt: new Date(),
        },
        $unset: { lockedUntil: '' },
      },
    );

    await this.audit.record({
      action: 'auth.login',
      actorId: user._id.toHexString(),
      actorName: user.fullName,
      actorRole: user.role,
      ...target,
      ip,
    });

    return {
      token: await this.signToken(user),
      user: this.toSession(user),
    };
  }

  // Used by the guard on every protected request.
  async authenticate(token: string): Promise<ClassSessionUser> {
    let payload: {
      sub: string;
      typ: string;
      tv: number;
    };

    try {
      payload = await this.jwt.verifyAsync(token, {
        secret: classJwtSecret(),
      });
    } catch {
      throw new UnauthorizedException('Please log in again.');
    }

    if (payload.typ !== 'class' || !ObjectId.isValid(payload.sub)) {
      throw new UnauthorizedException('Please log in again.');
    }

    const user = await this.db
      .users()
      .findOne({ _id: new ObjectId(payload.sub) });

    if (
      !user ||
      user.status !== 'active' ||
      user.tokenVersion !== payload.tv
    ) {
      throw new UnauthorizedException('Please log in again.');
    }

    return this.toSession(user);
  }
}