// backend/src/class/controllers/class-engage-learn.controller.ts
//
// Student side of attendance and notices.

import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassRoles } from '../auth/class-roles.decorator';
import { ClassAttendanceService } from '../services/class-attendance.service';
import { ClassNoticesService } from '../services/class-notices.service';
import { BatchIdPipe } from '../services/class-link-names.service';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;

@Controller('class/learn')
@UseGuards(ClassAuthGuard)
@ClassRoles('student')
export class ClassEngageLearnController {
  constructor(
    private readonly attendance: ClassAttendanceService,
    private readonly notices: ClassNoticesService,
  ) {}

  @Get('batches/:batchId/attendance')
  myAttendance(@Param('batchId', BatchIdPipe) batchId: string, @Req() req: Request) {
    return this.attendance.mine(userOf(req), toObjectId(batchId, 'Batch'));
  }

  @Get('notices')
  myNotices(@Req() req: Request) {
    return this.notices.mine(userOf(req));
  }
}