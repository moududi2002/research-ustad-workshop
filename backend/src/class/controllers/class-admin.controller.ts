// backend/src/class/controllers/class-admin.controller.ts
//
// Super Admin only: users, permissions, activity log.

import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassRoles } from '../auth/class-roles.decorator';
import {
  CLASS_PERMISSION_CATALOG,
  ROLE_DEFAULT_PERMISSIONS,
} from '../config/class.permissions';
import {
  CreateClassUserDto,
  CreateFromTeamMemberDto,
  UpdateClassUserDto,
} from '../dto/class-admin.dto';
import { ClassAuditService } from '../services/class-audit.service';
import { ClassTeamMembersService } from '../services/class-team-members.service';
import { ClassUsersService } from '../services/class-users.service';
import { ClassSessionUser } from '../types/class.types';

const actorOf = (req: Request) =>
  (req as any).classUser as ClassSessionUser;

const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/admin')
@UseGuards(ClassAuthGuard)
@ClassRoles('super_admin')
export class ClassAdminController {
  constructor(
    private readonly users: ClassUsersService,
    private readonly audit: ClassAuditService,
    private readonly team: ClassTeamMembersService,
  ) {}

  // The permission list and each role's defaults (single source for the UI).
  @Get('permissions')
  permissions() {
    return {
      catalog: CLASS_PERMISSION_CATALOG,
      defaults: ROLE_DEFAULT_PERMISSIONS,
    };
  }

  @Get('users')
  list(
    @Query('role') role?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.users.list({
      role,
      status,
      search,
      page: Number(page),
      limit: Number(limit),
    });
  }

  // Team page members (from researchustad.org) for "Add from team member".
  @Get('team-members')
  teamMembers(@Query('search') search?: string, @Query('refresh') refresh?: string) {
    return this.team.list(search, refresh === '1');
  }

  @Post('users/from-team-member')
  createFromTeamMember(@Body() dto: CreateFromTeamMemberDto, @Req() req: Request) {
    return this.users.createFromTeamMember(dto, actorOf(req), ipOf(req));
  }

  @Post('users')
  create(@Body() dto: CreateClassUserDto, @Req() req: Request) {
    return this.users.create(dto, actorOf(req), ipOf(req));
  }

  @Patch('users/:id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateClassUserDto,
    @Req() req: Request,
  ) {
    return this.users.update(id, dto, actorOf(req), ipOf(req));
  }

  @Post('users/:id/reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Param('id') id: string, @Req() req: Request) {
    return this.users.resetPassword(id, actorOf(req), ipOf(req));
  }

  @Get('audit-logs')
  auditLogs(
    @Query('group') group?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.audit.list({
      group,
      search,
      page: Number(page),
      limit: Number(limit),
    });
  }
}