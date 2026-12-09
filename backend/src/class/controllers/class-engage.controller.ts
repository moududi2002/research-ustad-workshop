// backend/src/class/controllers/class-engage.controller.ts
//
// Attendance (attendance.manage) and notices (announcements.manage) for
// Admin and Teacher. The batch list comes from GET class/assess/batches.

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import {
  CreateNoticeDto,
  SaveAttendanceDto,
  UpdateNoticeDto,
} from '../dto/class-engage.dto';
import { ClassAttendanceService } from '../services/class-attendance.service';
import { ClassNoticesService } from '../services/class-notices.service';
import { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/engage')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin', 'teacher')
export class ClassEngageController {
  constructor(
    private readonly attendance: ClassAttendanceService,
    private readonly notices: ClassNoticesService,
  ) {}

  /* --------------------------------------------------------- attendance */

  @Get('batches/:batchId/attendance/sessions')
  @ClassPermissions('attendance.manage')
  sessions(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.attendance.sessions(userOf(req), batchId);
  }

  @Get('batches/:batchId/attendance/report')
  @ClassPermissions('attendance.manage')
  report(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.attendance.report(userOf(req), batchId);
  }

  @Get('sessions/:id/attendance')
  @ClassPermissions('attendance.manage')
  sheet(@Param('id') id: string, @Req() req: Request) {
    return this.attendance.sheet(userOf(req), id);
  }

  @Put('sessions/:id/attendance')
  @ClassPermissions('attendance.manage')
  save(
    @Param('id') id: string,
    @Body() dto: SaveAttendanceDto,
    @Req() req: Request,
  ) {
    return this.attendance.save(userOf(req), id, dto, ipOf(req));
  }

  /* ------------------------------------------------------------ notices */

  @Get('batches/:batchId/notices')
  @ClassPermissions('announcements.manage')
  listNotices(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.notices.list(userOf(req), batchId);
  }

  // audience "all" inside the body is allowed for Admin / Super Admin only
  // (checked in the service).
  @Post('batches/:batchId/notices')
  @ClassPermissions('announcements.manage')
  createNotice(
    @Param('batchId') batchId: string,
    @Body() dto: CreateNoticeDto,
    @Req() req: Request,
  ) {
    return this.notices.create(userOf(req), batchId, dto, ipOf(req));
  }

  @Patch('notices/:id')
  @ClassPermissions('announcements.manage')
  updateNotice(
    @Param('id') id: string,
    @Body() dto: UpdateNoticeDto,
    @Req() req: Request,
  ) {
    return this.notices.update(userOf(req), id, dto, ipOf(req));
  }

  @Delete('notices/:id')
  @ClassPermissions('announcements.manage')
  removeNotice(@Param('id') id: string, @Req() req: Request) {
    return this.notices.remove(userOf(req), id, ipOf(req));
  }
}