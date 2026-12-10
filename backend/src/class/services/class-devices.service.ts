// backend/src/class/services/class-devices.service.ts
//
// "Where am I logged in": the list of the user's devices and the way to log
// one of them (or all the others) out. Only the person's own sessions are
// ever read or ended.

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassSessionUser } from '../types/class.types';
import { ClassAuditService } from './class-audit.service';

@Injectable()
export class ClassDevicesService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
  ) {}

  private async tokenVersion(user: ClassSessionUser): Promise<number> {
    const row = await this.db
      .users()
      .findOne({ _id: new ObjectId(user.id) }, { projection: { tokenVersion: 1 } });

    return row?.tokenVersion ?? 0;
  }

  async list(user: ClassSessionUser) {
    const rows = await this.db
      .loginSessions()
      .find({
        userId: new ObjectId(user.id),
        tv: await this.tokenVersion(user),
        expiresAt: { $gt: new Date() },
      })
      .sort({ lastSeenAt: -1 })
      .toArray();

    return {
      // false: this login was made before devices were tracked.
      tracked: Boolean(user.sessionId),
      rows: rows.map((row) => ({
        id: row._id.toHexString(),
        browser: row.browser,
        os: row.os,
        kind: row.kind,
        ip: row.ip,
        createdAt: row.createdAt,
        lastSeenAt: row.lastSeenAt,
        current: row._id.toHexString() === user.sessionId,
      })),
    };
  }

  // Logs one other device out.
  async revoke(user: ClassSessionUser, id: string, ip = '') {
    if (!ObjectId.isValid(id)) throw new NotFoundException('Device not found.');

    if (id === user.sessionId) {
      throw new BadRequestException('This is the device you are using. Use Logout instead.');
    }

    const { deletedCount } = await this.db
      .loginSessions()
      .deleteMany({ _id: new ObjectId(id), userId: new ObjectId(user.id) });

    if (!deletedCount) throw new NotFoundException('Device not found.');

    await this.audit.record({
      action: 'auth.session_revoked',
      ...this.audit.actor(user),
      targetType: 'user',
      targetId: user.id,
      targetLabel: user.email,
      ip,
    });

    return { success: true };
  }

  // Logs every other device out; this one stays.
  async revokeOthers(user: ClassSessionUser, ip = '') {
    const filter: Record<string, any> = { userId: new ObjectId(user.id) };

    if (user.sessionId) filter._id = { $ne: new ObjectId(user.sessionId) };

    const { deletedCount } = await this.db.loginSessions().deleteMany(filter);

    await this.audit.record({
      action: 'auth.sessions_revoked',
      ...this.audit.actor(user),
      targetType: 'user',
      targetId: user.id,
      targetLabel: user.email,
      meta: { count: deletedCount },
      ip,
    });

    return { success: true, ended: deletedCount };
  }
}