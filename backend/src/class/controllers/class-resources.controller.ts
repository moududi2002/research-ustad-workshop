// backend/src/class/controllers/class-resources.controller.ts
//
// Resources. Admin and Teacher manage them (permission resources.manage);
// students read the published ones of their own batches.

import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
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
  CreateMuxUploadDto,
  CreateResourceDto,
  ResourceCommentDto,
  UpdateResourceDto,
} from '../dto/class-academic.dto';
import { ClassResourcesService } from '../services/class-resources.service';
import { BatchIdPipe } from '../services/class-link-names.service';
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

  /* ------------------------------------- Mux videos (Admin / Super Admin) */

  @Get('mux/status')
  @ClassRoles('admin', 'super_admin', 'teacher')
  @ClassPermissions('resources.manage')
  muxStatus(@Req() req: Request) {
    return this.resources.muxStatus(userOf(req));
  }

  @Post('mux/domain-lock')
  @ClassRoles('admin', 'super_admin')
  @ClassPermissions('resources.manage')
  domainLock(@Req() req: Request) {
    return this.resources.createDomainLock(userOf(req), ipOf(req));
  }

  @Post('batches/:batchId/mux')
  @ClassRoles('admin', 'super_admin')
  @ClassPermissions('resources.manage')
  startVideo(
    @Param('batchId') batchId: string,
    @Body() dto: CreateMuxUploadDto,
    @Req() req: Request,
  ) {
    return this.resources.createMuxUpload(
      userOf(req),
      batchId,
      dto,
      req.headers.origin as string | undefined,
      ipOf(req),
    );
  }

  @Post(':id/mux-sync')
  @ClassRoles('admin', 'super_admin', 'teacher')
  @ClassPermissions('resources.manage')
  syncVideo(@Param('id') id: string, @Req() req: Request) {
    return this.resources.syncMux(userOf(req), id);
  }

  @Get(':id/mux-preview')
  @Header('Cache-Control', 'no-store')
  @ClassRoles('admin', 'super_admin', 'teacher')
  @ClassPermissions('resources.manage')
  previewVideo(@Param('id') id: string, @Req() req: Request) {
    return this.resources.previewMux(userOf(req), id);
  }

  @Post(':id/comments')
  @ClassRoles('admin', 'super_admin', 'teacher')
  @ClassPermissions('resources.manage')
  comment(@Param('id') id: string, @Body() dto: ResourceCommentDto, @Req() req: Request) {
    return this.resources.addComment(userOf(req), id, dto, ipOf(req));
  }

  @Delete(':id/comments/:commentId')
  @ClassRoles('admin', 'super_admin', 'teacher')
  @ClassPermissions('resources.manage')
  uncomment(@Param('id') id: string, @Param('commentId') commentId: string, @Req() req: Request) {
    return this.resources.removeComment(userOf(req), id, commentId);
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

  // The playback token must never be cached or stored.
  @Get('my/watch/:id')
  @Header('Cache-Control', 'no-store')
  @ClassRoles('student')
  watch(@Param('id') id: string, @Req() req: Request) {
    return this.resources.studentWatch(userOf(req), id);
  }

  @Get('my/:batchId')
  @ClassRoles('student')
  myList(@Param('batchId', BatchIdPipe) batchId: string, @Req() req: Request) {
    return this.resources.studentList(userOf(req), batchId);
  }
}