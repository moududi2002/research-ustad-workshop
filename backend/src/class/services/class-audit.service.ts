// backend/src/class/services/class-audit.service.ts
//
// Activity log / audit trail. record() never throws: a logging problem must
// not break the action being logged.

import { Injectable, Logger } from '@nestjs/common';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassAuditLog, ClassSessionUser } from '../types/class.types';
import { escapeRegex } from '../utils/class-helpers';
import { avatarLookup } from '../utils/class-avatar-lookup';

export type AuditEntry = Omit<ClassAuditLog, '_id' | 'createdAt'>;

@Injectable()
export class ClassAuditService {
  private readonly logger = new Logger(ClassAuditService.name);

  constructor(private readonly db: ClassDatabaseService) {}

  // Actor fields for a logged-in user.
  actor(user: ClassSessionUser) {
    return {
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
    };
  }

  async record(entry: AuditEntry): Promise<void> {
    try {
      await this.db.auditLogs().insertOne({
        ...entry,
        createdAt: new Date(),
      });
    } catch (error) {
      this.logger.warn(
        `Audit log failed (${entry.action}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async list(query: {
    group?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 25));

    const filter: Record<string, any> = {};

    // group = the part before the dot: auth, user, student ...
    if (query.group && /^[a-z_]{2,30}$/.test(query.group)) {
      filter.action = new RegExp(`^${query.group}\\.`);
    }

    const search = String(query.search || '').trim().slice(0, 80);

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');

      filter.$or = [
        { actorName: regex },
        { targetLabel: regex },
        { action: regex },
        { ip: regex },
      ];
    }

    const [rows, total] = await Promise.all([
      this.db
        .auditLogs()
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      this.db.auditLogs().countDocuments(filter),
    ]);

    // Pictures of the people who did the actions.
    const pictures = await avatarLookup(this.db, rows.map((row) => row.actorId));

    return {
      page,
      pageSize: limit,
      total,
      rows: rows.map((row) => ({
        id: String(row._id),
        action: row.action,
        actorId: row.actorId || null,
        actorAvatar: (row.actorId && pictures.get(String(row.actorId))) || null,
        actorName: row.actorName || null,
        actorRole: row.actorRole || null,
        targetType: row.targetType || null,
        targetLabel: row.targetLabel || null,
        meta: row.meta || null,
        ip: row.ip || null,
        createdAt: row.createdAt,
      })),
    };
  }
}