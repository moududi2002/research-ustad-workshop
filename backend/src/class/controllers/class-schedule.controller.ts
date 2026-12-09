// backend/src/class/controllers/class-schedule.controller.ts
//
// Routine (admin): when each class is and its live-class link.

import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import { UpdateSessionScheduleDto } from '../dto/class-academic.dto';
import { ClassScheduleService } from '../services/class-schedule.service';
import { ClassSessionUser } from '../types/class.types';

@Controller('class/routine')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin')
@ClassPermissions('routines.manage')
export class ClassScheduleController {
  constructor(private readonly schedule: ClassScheduleService) {}

  @Get('batches')
  batches() {
    return this.schedule.batchOptions();
  }

  @Get('batches/:batchId')
  batchRoutine(@Param('batchId') batchId: string) {
    return this.schedule.batchRoutine(batchId);
  }

  @Patch('sessions/:id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSessionScheduleDto,
    @Req() req: Request,
  ) {
    return this.schedule.updateSchedule(
      id,
      dto,
      (req as any).classUser as ClassSessionUser,
      req.ip || 'unknown',
    );
  }
}