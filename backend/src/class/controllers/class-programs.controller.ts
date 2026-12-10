// backend/src/class/controllers/class-programs.controller.ts
//
// Admin: programs (courses / workshops people registered for), the batch
// dropdown and "Sync". Student: the Student ID and registered programs.

import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import {
  CreateProgramBatchDto,
  LinkProgramDto,
} from '../dto/class-programs.dto';
import { ClassProgramsService } from '../services/class-programs.service';
import { ClassStudentRegistryService } from '../services/class-student-registry.service';
import { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/programs')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin')
@ClassPermissions('courses.manage')
export class ClassProgramsController {
  constructor(
    private readonly programs: ClassProgramsService,
    private readonly registry: ClassStudentRegistryService,
  ) {}

  @Get()
  list() {
    return this.programs.list();
  }

  // Give a Student ID to everyone who does not have one yet.
  @Post('sync-ids')
  @ClassPermissions('students.manage')
  async syncIds() {
    const result = await this.registry.sync();

    return { result };
  }

  @Post('batches')
  createBatch(@Body() dto: CreateProgramBatchDto, @Req() req: Request) {
    return this.programs.createBatch(dto, userOf(req), ipOf(req));
  }

  @Put('batches/:batchId')
  link(
    @Param('batchId') batchId: string,
    @Body() dto: LinkProgramDto,
    @Req() req: Request,
  ) {
    return this.programs.link(batchId, dto.programKey, userOf(req), ipOf(req));
  }

  @Post('batches/:batchId/sync')
  @ClassPermissions('students.manage')
  async sync(@Param('batchId') batchId: string, @Req() req: Request) {
    return {
      result: await this.programs.syncBatch(batchId, userOf(req), ipOf(req)),
    };
  }
}

@Controller('class/learn/programs')
@UseGuards(ClassAuthGuard)
@ClassRoles('student')
export class ClassProgramsLearnController {
  constructor(private readonly programs: ClassProgramsService) {}

  @Get()
  mine(@Req() req: Request) {
    return this.programs.mine(userOf(req));
  }
}