// backend/src/class/controllers/class-classroom.controller.ts
//
//   GET  /api/class/classroom/courses         courses for the Classroom menu
//   GET  /api/class/classroom/manage          (admin) courses / batches for Classroom Management
//   PATCH /api/class/classroom/:course/deck   (admin) slide settings of a course
//   GET  /api/class/classroom/:course         classes + access of this user
//   GET  /api/class/classroom/authz           (classroom backend) who may present
//   POST /api/class/classroom/keep-alive      class day: keep the login alive

import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassRoles } from '../auth/class-roles.decorator';
import { CLASS_COOKIE } from '../config/class.constants';
import { DeckSettingsDto } from '../classroom-live/dto/deck-settings.dto';
import { ClassClassroomService } from '../services/class-classroom.service';
import type { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;

@Controller('class/classroom')
@UseGuards(ClassAuthGuard)
export class ClassClassroomController {
  constructor(private readonly classroom: ClassClassroomService) {}

  @Get('courses')
  courses(@Req() req: Request) {
    return this.classroom.courses(userOf(req));
  }

  @Get('manage')
  @ClassRoles('admin', 'super_admin')
  manage() {
    return this.classroom.manageable();
  }

  @Get('authz')
  authz(@Req() req: Request) {
    return this.classroom.authz(userOf(req));
  }

  @Post('keep-alive')
  @HttpCode(HttpStatus.OK)
  async keepAlive(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const header = String(req.headers.authorization || '');
    const current =
      (req as any).cookies?.[CLASS_COOKIE] || (header.startsWith('Bearer ') ? header.slice(7) : '');

    const renewed = await this.classroom.keepAlive(userOf(req), current);
    if (!renewed) return { extended: false };

    res.cookie(CLASS_COOKIE, renewed.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: renewed.expiresAt.getTime() - Date.now(),
    });
    return { extended: true, until: renewed.expiresAt.toISOString() };
  }

  @Patch(':course/deck')
  @ClassRoles('admin', 'super_admin')
  deck(@Param('course') course: string, @Body() dto: DeckSettingsDto) {
    return this.classroom.updateDeck(course, dto);
  }

  @Get(':course')
  course(@Param('course') course: string, @Req() req: Request) {
    return this.classroom.courseView(course, userOf(req));
  }
}
