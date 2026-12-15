// backend/src/class/services/class-users.service.ts
//
// Super Admin: create Admin / Teacher accounts, change role & permissions,
// enable / disable, reset passwords.

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';
import * as bcrypt from 'bcrypt';

import { avatarOf } from '../utils/class-profile-helpers';

import { CLASS_ROLES, ClassRole } from '../config/class.constants';
import {
  ROLE_DEFAULT_PERMISSIONS,
  effectivePermissions,
  sanitizePermissions,
} from '../config/class.permissions';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassSessionUser, ClassUser } from '../types/class.types';
import {
  escapeRegex,
  generateTemporaryPassword,
} from '../utils/class-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassMailService } from './class-mail.service';
import { ClassTeamMembersService } from './class-team-members.service';
import { ClassStudentProfileService, type DetailChanges } from './class-student-profile.service';

const ROLE_LABEL: Record<ClassRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  teacher: 'Teacher',
  student: 'Student',
};

@Injectable()
export class ClassUsersService {
  private readonly logger = new Logger(ClassUsersService.name);

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly mail: ClassMailService,
    private readonly audit: ClassAuditService,
    private readonly team: ClassTeamMembersService,
    private readonly profiles: ClassStudentProfileService,
  ) {}

  // Never expose the hash or login counters.
  private toRecord(user: ClassUser) {
    return {
      id: user._id.toHexString(),
      role: user.role,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone || null,
      profileUrl: user.profileUrl || null,
      avatar: avatarOf(user),
      teamMemberId: user.teamMemberId || null,
      studentId: user.studentId || null,
      status: user.status,
      permissions: effectivePermissions(user),
      mustChangePassword: user.mustChangePassword === true,
      lastLoginAt: user.lastLoginAt || null,
      createdAt: user.createdAt,
    };
  }

  private async findManaged(id: string): Promise<ClassUser> {
    if (!ObjectId.isValid(id)) {
      throw new NotFoundException('User not found');
    }

    const user = await this.db.users().findOne({ _id: new ObjectId(id) });

    if (!user) throw new NotFoundException('User not found');

    // Super Admin accounts cannot be edited through the API.
    if (user.role === 'super_admin') {
      throw new ForbiddenException('Super Admin accounts cannot be changed here.');
    }

    return user;
  }

  /* ------------------------------------------------------------- list */

  async list(query: {
    role?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

    const filter: Record<string, any> = {};

    if (query.role && (CLASS_ROLES as readonly string[]).includes(query.role)) {
      filter.role = query.role;
    }

    if (query.status === 'active' || query.status === 'disabled') {
      filter.status = query.status;
    }

    const search = String(query.search || '').trim().slice(0, 80);

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');

      filter.$or = [
        { fullName: regex },
        { email: regex },
        { studentId: regex },
      ];
    }

    const users = this.db.users();

    const [rows, total, grouped] = await Promise.all([
      users
        .find(filter, { projection: { passwordHash: 0 } })
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      users.countDocuments(filter),
      users
        .aggregate<{ _id: ClassRole; count: number }>([
          { $group: { _id: '$role', count: { $sum: 1 } } },
        ])
        .toArray(),
    ]);

    const counts: Record<string, number> = {
      super_admin: 0,
      admin: 0,
      teacher: 0,
      student: 0,
    };

    for (const item of grouped) counts[item._id] = item.count;

    return {
      page,
      pageSize: limit,
      total,
      counts,
      rows: rows.map((user) => this.toRecord(user as ClassUser)),
    };
  }

  /* ----------------------------------------------------------- create */

  async create(
    input: {
      fullName: string;
      email: string;
      phone?: string;
      role: 'admin' | 'teacher';
      permissions?: string[];
      profileUrl?: string;
      teamMemberId?: string;
      photoUrl?: string;
    },
    actor: ClassSessionUser,
    ip: string,
  ) {
    const email = input.email.trim().toLowerCase();

    if (await this.db.users().findOne({ emailNormalized: email })) {
      throw new ConflictException('An account with this email already exists.');
    }

    const temporaryPassword = generateTemporaryPassword();
    const now = new Date();

    const permissions =
      input.permissions === undefined
        ? [...ROLE_DEFAULT_PERMISSIONS[input.role]]
        : sanitizePermissions(input.permissions);

    const doc = {
      role: input.role,
      fullName: input.fullName.trim(),
      email,
      emailNormalized: email,
      phone: input.phone?.trim() || undefined,
      ...(input.profileUrl?.trim() ? { profileUrl: input.profileUrl.trim() } : {}),
      ...(input.teamMemberId ? { teamMemberId: input.teamMemberId } : {}),
      // The photo of the team page is the starting picture.
      ...(input.photoUrl ? { photoUrl: input.photoUrl } : {}),
      ...(input.teamMemberId ? { photoChecked: true } : {}),
      passwordHash: await bcrypt.hash(temporaryPassword, 12),
      permissions,
      mustChangePassword: true,
      status: 'active',
      tokenVersion: 0,
      failedLogins: 0,
      createdBy: actor.id,
      createdAt: now,
      updatedAt: now,
    } as ClassUser;

    try {
      const result = await this.db.users().insertOne(doc);
      doc._id = result.insertedId;
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }

      throw error;
    }

    let emailSent = true;

    try {
      await this.mail.sendTemporaryPassword(
        email,
        doc.fullName,
        temporaryPassword,
        'created',
        ROLE_LABEL[input.role],
      );
    } catch (error) {
      emailSent = false;
      this.logger.error(
        `Account email failed for ${email}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    await this.audit.record({
      action: 'user.created',
      ...this.audit.actor(actor),
      targetType: 'user',
      targetId: doc._id.toHexString(),
      targetLabel: email,
      meta: {
        role: input.role,
        emailSent,
        ...(input.teamMemberId ? { fromTeamMember: true } : {}),
      },
      ip,
    });

    // The temporary password is shown to the Super Admin only this once.
    return {
      user: this.toRecord(doc),
      temporaryPassword,
      emailSent,
    };
  }

  // Admin / Teacher from a member of the team page. Name, email and phone
  // come from the main site, never from the browser. The login ID and a
  // temporary password are emailed, exactly like a new user.
  async createFromTeamMember(
    input: {
      memberId: string;
      role: 'admin' | 'teacher';
      permissions?: string[];
      profileUrl?: string;
    },
    actor: ClassSessionUser,
    ip: string,
  ) {
    const member = await this.team.get(input.memberId);

    return this.create(
      {
        fullName: member.fullName,
        email: member.email,
        phone: member.phone ?? undefined,
        role: input.role,
        permissions: input.permissions,
        profileUrl: input.profileUrl === undefined ? member.profileUrl : input.profileUrl,
        teamMemberId: member.id,
        photoUrl: member.image ?? undefined,
      },
      actor,
      ip,
    );
  }

  /* ----------------------------------------------------------- update */

  async update(
    id: string,
    input: {
      fullName?: string;
      phone?: string;
      role?: 'admin' | 'teacher';
      permissions?: string[];
      status?: 'active' | 'disabled';
      profileUrl?: string;
    },
    actor: ClassSessionUser,
    ip: string,
  ) {
    const user = await this.findManaged(id);

    const set: Record<string, unknown> = { updatedAt: new Date() };
    const unset: Record<string, ''> = {};
    const changes: string[] = [];

    if (input.fullName !== undefined && input.fullName.trim() !== user.fullName) {
      set.fullName = input.fullName.trim();
      changes.push('name');
    }

    if (input.phone !== undefined && input.phone.trim() !== (user.phone || '')) {
      set.phone = input.phone.trim();
      changes.push('phone');
    }

    if (input.profileUrl !== undefined) {
      const link = input.profileUrl.trim();

      if (link !== (user.profileUrl || '')) {
        if (link) set.profileUrl = link;
        else unset.profileUrl = '';

        changes.push('profile link');
      }
    }

    const isStaff = user.role === 'admin' || user.role === 'teacher';

    if (input.role !== undefined && input.role !== user.role) {
      if (!isStaff) {
        throw new BadRequestException('Only Admin and Teacher roles can be changed.');
      }

      set.role = input.role;
      changes.push(`role: ${user.role} -> ${input.role}`);

      // New role without explicit permissions: start from its defaults.
      if (input.permissions === undefined) {
        set.permissions = [...ROLE_DEFAULT_PERMISSIONS[input.role]];
      }
    }

    if (input.permissions !== undefined) {
      if (!isStaff) {
        throw new BadRequestException('Permissions apply to Admin and Teacher only.');
      }

      set.permissions = sanitizePermissions(input.permissions);
      changes.push('permissions');
    }

    if (input.status !== undefined && input.status !== user.status) {
      set.status = input.status;
      changes.push(input.status === 'disabled' ? 'disabled' : 'enabled');
    }

    if (changes.length === 0) {
      return { user: this.toRecord(user) };
    }

    const update: Record<string, any> = { $set: set };

    if (Object.keys(unset).length > 0) update.$unset = unset;

    // Disabling (or a role change) ends every existing session.
    if (set.status === 'disabled' || set.role) {
      update.$inc = { tokenVersion: 1 };
    }

    await this.db.users().updateOne({ _id: user._id }, update);

    // Name / phone: every other copy of the person too (registry,
    // registration forms, certificates, posts).
    const details: DetailChanges = {};
    if (set.fullName !== undefined) details.fullName = set.fullName as string;
    if (set.phone !== undefined) details.phone = set.phone as string;
    if (Object.keys(details).length) await this.profiles.syncDetails(user, details, false);

    const updated = await this.db.users().findOne({ _id: user._id });

    const action =
      set.status === 'disabled'
        ? 'user.disabled'
        : set.status === 'active'
          ? 'user.enabled'
          : 'user.updated';

    await this.audit.record({
      action,
      ...this.audit.actor(actor),
      targetType: 'user',
      targetId: user._id.toHexString(),
      targetLabel: user.email,
      meta: { changes },
      ip,
    });

    return { user: this.toRecord(updated!) };
  }

  /* --------------------------------------------------- reset password */

  async resetPassword(id: string, actor: ClassSessionUser, ip: string) {
    const user = await this.findManaged(id);

    const temporaryPassword = generateTemporaryPassword();

    await this.db.users().updateOne(
      { _id: user._id },
      {
        $set: {
          passwordHash: await bcrypt.hash(temporaryPassword, 12),
          mustChangePassword: true,
          tokenVersion: user.tokenVersion + 1,
          failedLogins: 0,
          updatedAt: new Date(),
        },
        $unset: { lockedUntil: '' },
      },
    );

    let emailSent = true;

    try {
      await this.mail.sendTemporaryPassword(
        user.email,
        user.fullName,
        temporaryPassword,
        'reset',
        ROLE_LABEL[user.role],
      );
    } catch (error) {
      emailSent = false;
      this.logger.error(
        `Reset email failed for ${user.email}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    await this.audit.record({
      action: 'user.password_reset',
      ...this.audit.actor(actor),
      targetType: 'user',
      targetId: user._id.toHexString(),
      targetLabel: user.email,
      meta: { emailSent },
      ip,
    });

    return { temporaryPassword, emailSent };
  }
}