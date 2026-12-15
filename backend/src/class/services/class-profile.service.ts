// backend/src/class/services/class-profile.service.ts
//
// "My profile": every person has one. Everyone has a nickname and a picture;
// students also change their own details (class-student-profile.service).
// The picture comes from the team page of the main site until the
// person uploads another one.

import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Binary, ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassSessionUser, ClassUser } from '../types/class.types';
import {
  AVATAR_MAX_BYTES,
  NICKNAME_MAX,
  avatarOf,
  cleanNickname,
  detectAvatar,
} from '../utils/class-profile-helpers';
import { throttle } from '../utils/rate-limit';
import { ClassAuditService } from './class-audit.service';
import { ClassTeamMembersService } from './class-team-members.service';
import { ACADEMIC_STATUSES } from './class-student-profile.service';

export interface IncomingAvatar {
  size: number;
  buffer: Buffer;
}

@Injectable()
export class ClassProfileService {
  private readonly logger = new Logger(ClassProfileService.name);

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly team: ClassTeamMembersService,
  ) {}

  private async load(me: ClassSessionUser): Promise<ClassUser> {
    const user = await this.db.users().findOne({ _id: new ObjectId(me.id) });

    if (!user) throw new NotFoundException('Profile not found.');

    return user;
  }

  // Staff added from the team page get their photo from there. Older
  // accounts are filled in the first time the profile is opened.
  private async fillTeamPhoto(user: ClassUser): Promise<ClassUser> {
    if (!user.teamMemberId || user.avatarV || user.photoUrl || user.photoChecked) {
      return user;
    }

    try {
      const member = await this.team.get(user.teamMemberId);
      const set: Record<string, unknown> = { photoChecked: true };

      if (member.image) set.photoUrl = member.image;

      await this.db.users().updateOne({ _id: user._id }, { $set: set });

      return { ...user, ...set } as ClassUser;
    } catch (error: any) {
      // Main site not reachable: try again next time.
      if (error?.status === 404) {
        await this.db.users().updateOne({ _id: user._id }, { $set: { photoChecked: true } });
      } else {
        this.logger.warn(`Team photo lookup failed: ${error?.message ?? error}`);
      }

      return user;
    }
  }

  private shape(user: ClassUser) {
    return {
      nickname: user.nickname ?? '',
      avatar: avatarOf(user),
    };
  }

  /* --------------------------------------------------------------- read */

  async get(me: ClassSessionUser) {
    const user = await this.fillTeamPhoto(await this.load(me));
    const isStudent = user.role === 'student';

    const student =
      isStudent && user.studentId
        ? await this.db.students().findOne({ studentId: user.studentId })
        : null;

    // "details" is shown; students change it with PATCH /class/profile/details.
    return {
      id: user._id.toHexString(),
      role: user.role,
      ...this.shape(user),
      nicknameMax: NICKNAME_MAX,
      details: {
        fullName: user.fullName,
        email: user.email,
        phone: student?.phone || user.phone || null,
        studentId: user.studentId ?? null,
        university: student?.university || null,
        department: student?.department || null,
        academicStatus: student?.academicStatus || null,
        programs: (student?.programs ?? []).map((p) => ({
          key: p.key,
          registrationId: p.registrationId,
        })),
        profileUrl: user.profileUrl ?? null,
        joinedAt: user.createdAt,
      },
      // Students edit these themselves (the name only while allowed).
      editable: isStudent
        ? { canChangeName: (user.nameChangesLeft ?? 1) > 0, academicStatuses: ACADEMIC_STATUSES }
        : null,
    };
  }

  /* ------------------------------------------------------------ nickname */

  async setNickname(me: ClassSessionUser, input: unknown, ip: string) {
    throttle(`profile-edit:${me.id}`, 20, 10 * 60 * 1000);

    const nickname = cleanNickname(input);

    if (nickname === null) {
      throw new BadRequestException(
        `Nickname: up to ${NICKNAME_MAX} letters, numbers, spaces and . ' _ - only.`,
      );
    }

    const _id = new ObjectId(me.id);

    if (nickname) {
      await this.db.users().updateOne({ _id }, { $set: { nickname, updatedAt: new Date() } });
    } else {
      await this.db.users().updateOne({ _id }, { $unset: { nickname: '' }, $set: { updatedAt: new Date() } });
    }

    await this.audit.record({
      action: 'profile.nickname_changed',
      ...this.audit.actor(me),
      targetType: 'user',
      targetId: me.id,
      targetLabel: me.email,
      ip,
    });

    return { nickname };
  }

  /* -------------------------------------------------------------- avatar */

  async uploadAvatar(me: ClassSessionUser, file: IncomingAvatar | undefined, ip: string) {
    throttle(`avatar-upload:${me.id}`, 10, 10 * 60 * 1000);

    if (!file?.buffer?.length) {
      throw new BadRequestException('Choose a picture to upload.');
    }

    if (file.size > AVATAR_MAX_BYTES || file.buffer.length > AVATAR_MAX_BYTES) {
      throw new PayloadTooLargeException('The picture is too big (1 MB at most).');
    }

    const mime = detectAvatar(file.buffer);

    if (!mime) {
      throw new BadRequestException('Only JPEG, PNG or WebP pictures are allowed.');
    }

    const userId = new ObjectId(me.id);
    const v = Date.now();

    await this.db.avatars().deleteMany({ userId });
    await this.db.avatars().insertOne({
      userId,
      mime,
      data: new Binary(file.buffer),
      size: file.buffer.length,
      v,
      createdAt: new Date(),
    } as any);

    await this.db.users().updateOne(
      { _id: userId },
      { $set: { avatarV: v, updatedAt: new Date() } },
    );

    await this.audit.record({
      action: 'profile.photo_changed',
      ...this.audit.actor(me),
      targetType: 'user',
      targetId: me.id,
      targetLabel: me.email,
      ip,
    });

    return { avatar: { kind: 'upload' as const, v } };
  }

  // Back to the photo from the main site (or the letter avatar).
  async removeAvatar(me: ClassSessionUser, ip: string) {
    const userId = new ObjectId(me.id);

    await this.db.avatars().deleteMany({ userId });
    await this.db.users().updateOne(
      { _id: userId },
      { $unset: { avatarV: '' }, $set: { updatedAt: new Date() } },
    );

    await this.audit.record({
      action: 'profile.photo_removed',
      ...this.audit.actor(me),
      targetType: 'user',
      targetId: me.id,
      targetLabel: me.email,
      ip,
    });

    const user = await this.fillTeamPhoto(await this.load(me));

    return { avatar: avatarOf(user) };
  }

  // Both students are enrolled in at least one common batch.
  private async areClassmates(viewerId: string, other: ObjectId) {
    const mine = await this.db
      .enrollments()
      .find(
        { userId: new ObjectId(viewerId), status: { $in: ['active', 'completed'] } },
        { projection: { batchId: 1 } },
      )
      .toArray();

    if (!mine.length) return false;

    const shared = await this.db.enrollments().findOne(
      {
        batchId: { $in: mine.map((e) => e.batchId) },
        userId: other,
        status: { $in: ['active', 'completed'] },
      },
      { projection: { _id: 1 } },
    );

    return Boolean(shared);
  }

  // Who may see an uploaded picture: the owner, every staff member, and
  // anyone for a staff member's picture (students see their teachers).
  // A student's picture is also open to the classmates: students who share a
  // batch with them. Any other student gets "not found".
  async openAvatar(viewer: ClassSessionUser, userId: string) {
    if (!ObjectId.isValid(userId)) throw new NotFoundException('Picture not found.');

    const owner = new ObjectId(userId);
    const viewerIsStaff = viewer.role !== 'student';

    if (!viewerIsStaff && viewer.id !== userId) {
      const target = await this.db
        .users()
        .findOne({ _id: owner }, { projection: { role: 1 } });

      if (
        !target ||
        (target.role === 'student' && !(await this.areClassmates(viewer.id, owner)))
      ) {
        throw new NotFoundException('Picture not found.');
      }
    }

    const row = await this.db.avatars().findOne({ userId: owner });

    if (!row) throw new NotFoundException('Picture not found.');

    const raw: any = row.data;
    const bytes = Buffer.from(raw?.buffer ?? raw);

    return { mime: row.mime, v: row.v, bytes };
  }
}