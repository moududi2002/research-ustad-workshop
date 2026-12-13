// backend/src/class/controllers/class-outreach.controller.ts
//
// Mail & SMS. Super Admin always; an Admin needs "outreach.manage".

import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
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
  PreviewOutreachDto,
  ResolveOutreachDto,
  SaveOutreachTemplateDto,
  SendOutreachDto,
  TestOutreachDto,
} from '../dto/class-outreach.dto';
import { ClassOutreachService } from '../services/class-outreach.service';
import { ClassSessionUser } from '../types/class.types';

const ipOf = (req: Request) => req.ip || 'unknown';

function allowed(req: Request): ClassSessionUser {
  const user = (req as any).classUser as ClassSessionUser;
  if (user.role !== 'super_admin' && !user.permissions.includes('outreach.manage')) {
    throw new ForbiddenException('You do not have permission for Mail & SMS.');
  }
  return user;
}

@Controller('class/outreach')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin')
export class ClassOutreachController {
  constructor(private readonly outreach: ClassOutreachService) {}

  @Get('audience')
  audience(@Req() req: Request) {
    allowed(req);
    return this.outreach.audience();
  }

  @Get('recipients')
  recipients(
    @Req() req: Request,
    @Query('source') source?: string,
    @Query('courseId') courseId?: string,
    @Query('batchId') batchId?: string,
    @Query('programKey') programKey?: string,
    @Query('status') status?: string,
  ) {
    allowed(req);
    return this.outreach.recipients({ source, courseId, batchId, programKey, status });
  }

  @Post('resolve')
  resolve(@Req() req: Request, @Body() dto: ResolveOutreachDto) {
    allowed(req);
    return this.outreach.resolve(dto.text);
  }

  @Post('preview')
  preview(@Req() req: Request, @Body() dto: PreviewOutreachDto) {
    allowed(req);
    return this.outreach.preview(dto);
  }

  @Post('test')
  test(@Req() req: Request, @Body() dto: TestOutreachDto) {
    return this.outreach.test(allowed(req), dto, ipOf(req));
  }

  @Post('campaigns')
  send(@Req() req: Request, @Body() dto: SendOutreachDto) {
    return this.outreach.send(allowed(req), dto, ipOf(req));
  }

  @Get('campaigns')
  campaigns(
    @Req() req: Request,
    @Query('channel') channel?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
  ) {
    allowed(req);
    return this.outreach.campaigns({ channel, search, page });
  }

  @Get('campaigns/:id')
  campaign(@Req() req: Request, @Param('id') id: string) {
    allowed(req);
    return this.outreach.campaign(id);
  }

  @Post('campaigns/:id/retry')
  retry(@Req() req: Request, @Param('id') id: string) {
    return this.outreach.retry(allowed(req), id, ipOf(req));
  }

  @Post('campaigns/:id/cancel')
  cancel(@Req() req: Request, @Param('id') id: string) {
    return this.outreach.cancel(allowed(req), id, ipOf(req));
  }

  @Get('templates')
  templates(@Req() req: Request) {
    allowed(req);
    return this.outreach.templates();
  }

  @Post('templates')
  createTemplate(@Req() req: Request, @Body() dto: SaveOutreachTemplateDto) {
    return this.outreach.saveTemplate(allowed(req), dto, ipOf(req));
  }

  @Patch('templates/:id')
  updateTemplate(@Req() req: Request, @Param('id') id: string, @Body() dto: SaveOutreachTemplateDto) {
    return this.outreach.saveTemplate(allowed(req), dto, ipOf(req), id);
  }

  @Delete('templates/:id')
  removeTemplate(@Req() req: Request, @Param('id') id: string) {
    return this.outreach.removeTemplate(allowed(req), id, ipOf(req));
  }
}
