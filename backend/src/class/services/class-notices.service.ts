// backend/src/class/services/class-notices.service.ts
//
// Notices. A notice belongs to one batch, or (Admin / Super Admin only) to
// every batch. Students see published notices of their own batches.

import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { CreateNoticeDto, UpdateNoticeDto } from '../dto/class-engage.dto';
import { ClassNotice } from '../types/class-engage.types';
import { ClassSessionUser } from '../types/class.types';
import { parseDate, toObjectId } from '../utils/class-academic-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassBatchAccessService } from './class-batch-access.service';
import { avatarLookup } from '../utils/class-avatar-lookup';
import type { AvatarInfo } from '../utils/class-profile-helpers';

@Injectable()
export class ClassNoticesService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly access: ClassBatchAccessService,
  ) {}

  private toManage(notice: ClassNotice, user: ClassSessionUser, pictures: Map<string, AvatarInfo>) {
    const global = notice.batchId === null;

    return {
      id: notice._id.toHexString(),
      scope: global ? ('all' as const) : ('batch' as const),
      title: notice.title,
      body: notice.body,
      pinned: notice.pinned,
      status: notice.status,
      publishAt: notice.publishAt ?? null,
      createdById: notice.createdBy ?? null,
      createdByName: notice.createdByName,
      createdByAvatar: pictures.get(notice.createdBy ?? '') ?? null,
      createdAt: notice.createdAt,
      // A teacher can read "all batches" notices but not change them.
      canEdit: !global || this.access.isStaffAdmin(user),
    };
  }

  private order(rows: ClassNotice[]) {
    return rows.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;

      return b.createdAt.getTime() - a.createdAt.getTime();
    });
  }

  /* ----------------------------------------------------------- manage */

  async list(user: ClassSessionUser, batchId: string) {
    const batch = await this.access.manageableBatch(user, batchId);

    const notices = await this.db
      .notices()
      .find({ $or: [{ batchId: batch._id }, { batchId: null }] })
      .toArray();

    const pictures = await avatarLookup(this.db, notices.map((n) => n.createdBy));

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      canWriteGlobal: this.access.isStaffAdmin(user),
      rows: this.order(notices).map((n) => this.toManage(n, user, pictures)),
    };
  }

  async create(
    user: ClassSessionUser,
    batchId: string,
    dto: CreateNoticeDto,
    ip: string,
  ) {
    const global = dto.audience === 'all';

    if (global && !this.access.isStaffAdmin(user)) {
      throw new ForbiddenException('Only an Admin can send a notice to every batch.');
    }

    const batch = await this.access.manageableBatch(user, batchId);
    const now = new Date();

    const doc = {
      batchId: global ? null : batch._id,
      title: dto.title.trim(),
      body: dto.body.trim(),
      pinned: dto.pinned === true,
      status: dto.status ?? 'published',
      publishAt: parseDate(dto.publishAt) ?? undefined,
      createdBy: user.id,
      createdByName: user.fullName,
      createdAt: now,
      updatedAt: now,
    } as ClassNotice;

    const result = await this.db.notices().insertOne(doc);
    doc._id = result.insertedId;

    await this.audit.record({
      action: 'notice.created',
      ...this.audit.actor(user),
      targetType: 'notice',
      targetId: doc._id.toHexString(),
      targetLabel: `${doc.title} (${global ? 'all batches' : batch.code})`,
      ip,
    });

    return { notice: this.toManage(doc, user, await avatarLookup(this.db, [doc.createdBy])) };
  }

  private async findForManage(user: ClassSessionUser, id: string) {
    const notice = await this.db.notices().findOne({ _id: toObjectId(id, 'Notice') });

    if (!notice) throw new NotFoundException('Notice not found');

    if (notice.batchId === null) {
      if (!this.access.isStaffAdmin(user)) {
        throw new ForbiddenException('Only an Admin can change a notice for every batch.');
      }

      return { notice, label: 'all batches' };
    }

    const batch = await this.access.manageableBatch(user, notice.batchId.toHexString());

    return { notice, label: batch.code };
  }

  async update(
    user: ClassSessionUser,
    id: string,
    dto: UpdateNoticeDto,
    ip: string,
  ) {
    const { notice, label } = await this.findForManage(user, id);

    const set: Record<string, any> = { updatedAt: new Date() };
    const unset: Record<string, ''> = {};

    if (dto.title !== undefined) set.title = dto.title.trim();
    if (dto.body !== undefined) set.body = dto.body.trim();
    if (dto.pinned !== undefined) set.pinned = dto.pinned;
    if (dto.status !== undefined) set.status = dto.status;

    const publishAt = parseDate(dto.publishAt);

    if (publishAt === null) unset.publishAt = '';
    else if (publishAt) set.publishAt = publishAt;

    await this.db.notices().updateOne(
      { _id: notice._id },
      Object.keys(unset).length ? { $set: set, $unset: unset } : { $set: set },
    );

    await this.audit.record({
      action: 'notice.updated',
      ...this.audit.actor(user),
      targetType: 'notice',
      targetId: notice._id.toHexString(),
      targetLabel: `${set.title ?? notice.title} (${label})`,
      meta: dto.status ? { status: dto.status } : undefined,
      ip,
    });

    const fresh = await this.db.notices().findOne({ _id: notice._id });

    return { notice: this.toManage(fresh!, user, await avatarLookup(this.db, [fresh!.createdBy])) };
  }

  async remove(user: ClassSessionUser, id: string, ip: string) {
    const { notice, label } = await this.findForManage(user, id);

    await this.db.notices().deleteOne({ _id: notice._id });

    await this.audit.record({
      action: 'notice.deleted',
      ...this.audit.actor(user),
      targetType: 'notice',
      targetId: notice._id.toHexString(),
      targetLabel: `${notice.title} (${label})`,
      ip,
    });

    return { success: true };
  }

  /* ---------------------------------------------------------- student */

  async mine(user: ClassSessionUser) {
    const enrollments = await this.db
      .enrollments()
      .find({ userId: new ObjectId(user.id), status: { $in: ['active', 'completed'] } })
      .toArray();

    const batches = await this.db
      .batches()
      .find({ _id: { $in: enrollments.map((e) => e.batchId) } })
      .toArray();

    // Only batches of published courses.
    const courses = await this.db
      .courses()
      .find({ _id: { $in: batches.map((b) => b.courseId) }, status: 'published' })
      .toArray();

    const okCourse = new Set(courses.map((c) => c._id.toHexString()));
    const visible = batches.filter((b) => okCourse.has(b.courseId.toHexString()));
    const code = new Map(visible.map((b) => [b._id.toHexString(), b.code]));

    const now = Date.now();

    const notices = await this.db
      .notices()
      .find({
        status: 'published',
        batchId: { $in: [...visible.map((b) => b._id), null] },
      })
      .toArray();

    const rows = this.order(
      notices.filter((n) => !n.publishAt || n.publishAt.getTime() <= now),
    ).slice(0, 100);

    const pictures = await avatarLookup(this.db, rows.map((n) => n.createdBy));

    return {
      rows: rows.map((n) => ({
        id: n._id.toHexString(),
        title: n.title,
        body: n.body,
        pinned: n.pinned,
        batchCode: n.batchId ? code.get(n.batchId.toHexString()) ?? '' : null,
        by: n.createdByName,
        byId: n.createdBy ?? null,
        byAvatar: pictures.get(n.createdBy ?? '') ?? null,
        at: n.publishAt ?? n.createdAt,
      })),
    };
  }
}