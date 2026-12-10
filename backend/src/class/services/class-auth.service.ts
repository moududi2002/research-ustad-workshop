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
import { cleanUserAgent, describeDevice } from '../utils/class-device-helpers';
import { normalizeStudentId } from '../utils/class-helpers';
import { ClassAuditService } from './class-audit.service';

// Devices that can be logged in at the same time. The oldest one is
// logged out when a new one comes.
export const MAX_LOGIN_SESSIONS = 10;
// "Last used" is saved at most this often, so browsing does not write every time.
const TOUCH_EVERY_MS = 5 * 60 * 1000;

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
  signToken(user: ClassUser, sessionId?: string): Promise<string> {
    return this.jwt.signAsync(
      {
        sub: user._id.toHexString(),
        typ: 'class',
        role: user.role,
        tv: user.tokenVersion,
        ...(sessionId ? { sid: sessionId } : {}),
      },
      {
        secret: classJwtSecret(),
        expiresIn: CLASS_SESSION_SECONDS,
      },
    );
  }

  // Records this login (device, IP) and returns its id for the token.
  async startSession(user: ClassUser, ip = '', userAgent = ''): Promise<string> {
    const sessions = this.db.loginSessions();
    const now = new Date();
    const agent = cleanUserAgent(userAgent);

    // Keep room for the new one: the least recently used ones are logged out.
    const live = await sessions
      .find({ userId: user._id, tv: user.tokenVersion })
      .sort({ lastSeenAt: -1 })
      .toArray();

    const extra = live.slice(MAX_LOGIN_SESSIONS - 1);

    if (extra.length > 0) {
      await sessions.deleteMany({ _id: { $in: extra.map((s) => s._id) } });
    }

    const { insertedId } = await sessions.insertOne({
      userId: user._id,
      tv: user.tokenVersion,
      createdAt: now,
      lastSeenAt: now,
      expiresAt: new Date(now.getTime() + CLASS_SESSION_SECONDS * 1000),
      ip: String(ip || '').slice(0, 64),
      userAgent: agent,
      ...describeDevice(agent),
    } as any);

    return insertedId.toHexString();
  }

  // A fresh token for this browser (after a password change the old ones are
  // dead, so the old session rows go too).
  async issueToken(user: ClassUser, ip = '', userAgent = ''): Promise<string> {
    await this.db.loginSessions().deleteMany({ userId: user._id });

    return this.signToken(user, await this.startSession(user, ip, userAgent));
  }

  // Logout of this browser. Never fails: a bad or old token is simply ignored.
  async endSession(token: string): Promise<void> {
    try {
      const payload: { sid?: string } = await this.jwt.verifyAsync(token, {
        secret: classJwtSecret(),
      });

      if (payload.sid && ObjectId.isValid(payload.sid)) {
        await this.db
          .loginSessions()
          .deleteOne({ _id: new ObjectId(payload.sid) });
      }
    } catch {
      // Nothing to end.
    }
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

  async login(
    identifierInput: string,
    password: string,
    ip = '',
    userAgent = '',
  ) {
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
      token: await this.signToken(
        user,
        await this.startSession(user, ip, userAgent),
      ),
      user: this.toSession(user),
    };
  }

  // Used by the guard on every protected request.
  async authenticate(token: string): Promise<ClassSessionUser> {
    let payload: {
      sub: string;
      typ: string;
      tv: number;
      sid?: string;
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

    // Tokens made after sessions were tracked carry a session id. It must
    // still exist: ending a session from another device is what removes it.
    if (payload.sid !== undefined) {
      if (!ObjectId.isValid(payload.sid)) {
        throw new UnauthorizedException('Please log in again.');
      }

      const sessions = this.db.loginSessions();
      const session = await sessions.findOne({
        _id: new ObjectId(payload.sid),
        userId: user._id,
      });

      if (!session) {
        throw new UnauthorizedException('Please log in again.');
      }

      if (Date.now() - new Date(session.lastSeenAt).getTime() > TOUCH_EVERY_MS) {
        await sessions.updateOne(
          { _id: session._id },
          { $set: { lastSeenAt: new Date() } },
        );
      }

      return { ...this.toSession(user), sessionId: payload.sid };
    }

    return this.toSession(user);
  }
}