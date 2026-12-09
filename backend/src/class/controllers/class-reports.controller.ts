// backend/src/class/controllers/class-reports.controller.ts
//
// Reports and analytics. Admin / Super Admin with reports.view.

import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import { ClassReportsService } from '../services/class-reports.service';
import { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;

@Controller('class/reports')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin')
@ClassPermissions('reports.view')
export class ClassReportsController {
  constructor(private readonly reports: ClassReportsService) {}

  @Get('batches')
  batches(@Req() req: Request) {
    return this.reports.batches(userOf(req));
  }

  @Get('overview')
  overview(@Req() req: Request) {
    return this.reports.overview(userOf(req));
  }

  @Get('batches/:batchId')
  batch(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.reports.batch(userOf(req), batchId);
  }
}