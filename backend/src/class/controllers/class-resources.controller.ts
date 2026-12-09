// backend/src/class/controllers/class-resources.controller.ts
//
// Resources. Admin and Teacher manage them (permission resources.manage);
// students read the published ones of their own batches.

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import {
  CreateResourceDto,
  UpdateResourceDto,
} from '../dto/class-academic.dto';
import { ClassResourcesService } from '../services/class-resources.service';
import { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) =>
  (req as any).classUser as ClassSessionUser;

const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/resources')
@UseGuards(ClassAuthGuard)
export class ClassResourcesController {
  constructor(private readonly resources: ClassResourcesService) {}

  /* ----------------------------------------------- admin / teacher */

  @Get('batches')
  @ClassRoles('admin', 'super_admin', 'teacher')
  @ClassPermissions('resources.manage')
  batches(@Req() req: Request) {
    return this.resources.batchOptions(userOf(req));
  }

  @Get('batches/:batchId')
  @ClassRoles('admin', 'super_admin', 'teacher')
  @ClassPermissions('resources.manage')
  list(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.resources.listForManage(userOf(req), batchId);
  }

  @Post('batches/:batchId')
  @ClassRoles('admin', 'super_admin', 'teacher')
  @ClassPermissions('resources.manage')
  create(
    @Param('batchId') batchId: string,
    @Body() dto: CreateResourceDto,
    @Req() req: Request,
  ) {
    return this.resources.create(userOf(req), batchId, dto, ipOf(req));
  }

  @Patch(':id')
  @ClassRoles('admin', 'super_admin', 'teacher')
  @ClassPermissions('resources.manage')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateResourceDto,
    @Req() req: Request,
  ) {
    return this.resources.update(userOf(req), id, dto, ipOf(req));
  }

  @Delete(':id')
  @ClassRoles('admin', 'super_admin', 'teacher')
  @ClassPermissions('resources.manage')
  remove(@Param('id') id: string, @Req() req: Request) {
    return this.resources.remove(userOf(req), id, ipOf(req));
  }

  /* --------------------------------------------------------- student */

  @Get('my/watch/:id')
  @ClassRoles('student')
  watch(@Param('id') id: string, @Req() req: Request) {
    return this.resources.studentWatch(userOf(req), id);
  }

  @Get('my/:batchId')
  @ClassRoles('student')
  myList(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.resources.studentList(userOf(req), batchId);
  }
}