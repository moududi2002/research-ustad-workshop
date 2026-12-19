// backend/src/class/controllers/class-learning.controller.ts
//
// Student and teacher side (read only), and the Admin live-class list.

import { Controller, Get, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassRoles } from '../auth/class-roles.decorator';
import { ClassLearningService } from '../services/class-learning.service';
import { ClassScheduleService } from '../services/class-schedule.service';
import { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) =>
  (req as any).classUser as ClassSessionUser;

@Controller('class/learn')
@UseGuards(ClassAuthGuard)
export class ClassLearningController {
  constructor(
    private readonly learning: ClassLearningService,
    private readonly schedule: ClassScheduleService,
  ) {}

  @Get('courses')
  @ClassRoles('student')
  myCourses(@Req() req: Request) {
    return this.learning.myCourses(userOf(req));
  }

  @Get('courses/:batchId')
  @ClassRoles('student')
  myBatch(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.learning.myBatch(userOf(req), batchId);
  }

  @Get('routine')
  @ClassRoles('student')
  myRoutine(@Req() req: Request) {
    return this.schedule.studentRoutine(userOf(req));
  }

  @Get('teaching')
  @ClassRoles('teacher')
  myTeaching(@Req() req: Request) {
    return this.learning.myTeaching(userOf(req));
  }

  // Every class with a time, for the Admin "Live classes" page.
  @Get('live-classes')
  @ClassRoles('admin', 'super_admin')
  liveClasses() {
    return this.schedule.staffClasses();
  }

  // The live-class link, only when the Join button is pressed.
  @Post('join/:sessionId')
  @HttpCode(HttpStatus.OK)
  @ClassRoles('student', 'teacher', 'admin', 'super_admin')
  join(@Param('sessionId') sessionId: string, @Req() req: Request) {
    return this.schedule.joinUrl(userOf(req), sessionId);
  }
}