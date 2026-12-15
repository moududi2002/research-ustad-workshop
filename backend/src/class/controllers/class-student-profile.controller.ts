// backend/src/class/controllers/class-student-profile.controller.ts
//
// Students: change own details, ask for a new account email.
// Admins (students.manage): decide email requests, allow a name change.

import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import {
  DecideEmailRequestDto,
  EmailChangeCodeDto,
  EmailChangeRequestDto,
  UpdateMyDetailsDto,
} from '../dto/class-profile.dto';
import { ClassStudentProfileService } from '../services/class-student-profile.service';
import { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/profile')
@UseGuards(ClassAuthGuard)
export class ClassStudentProfileController {
  constructor(private readonly profiles: ClassStudentProfileService) {}

  /* ------------------------------------------------------------ student */

  @Patch('details')
  @ClassRoles('student')
  details(@Body() dto: UpdateMyDetailsDto, @Req() req: Request) {
    return this.profiles.updateMine(userOf(req), dto, ipOf(req));
  }

  @Get('email-request')
  @ClassRoles('student')
  myRequest(@Req() req: Request) {
    return this.profiles.myRequest(userOf(req));
  }

  @Post('email-request')
  @ClassRoles('student')
  request(@Body() dto: EmailChangeRequestDto, @Req() req: Request) {
    return this.profiles.requestEmail(userOf(req), dto, ipOf(req));
  }

  @Delete('email-request')
  @ClassRoles('student')
  cancel(@Req() req: Request) {
    return this.profiles.cancelMine(userOf(req), ipOf(req));
  }

  @Post('email-request/code')
  @ClassRoles('student')
  sendCode(@Req() req: Request) {
    return this.profiles.sendCode(userOf(req));
  }

  @Post('email-request/confirm')
  @ClassRoles('student')
  confirm(@Body() dto: EmailChangeCodeDto, @Req() req: Request) {
    return this.profiles.confirmCode(userOf(req), dto.code, ipOf(req));
  }

  /* -------------------------------------------------------------- admin */

  @Get('requests')
  @ClassRoles('admin', 'super_admin')
  @ClassPermissions('students.manage')
  list(@Query('status') status?: string) {
    return this.profiles.listRequests(status);
  }

  @Post('requests/:id/decide')
  @ClassRoles('admin', 'super_admin')
  @ClassPermissions('students.manage')
  decide(@Param('id') id: string, @Body() dto: DecideEmailRequestDto, @Req() req: Request) {
    return this.profiles.decide(userOf(req), id, dto.approve, dto.note ?? '', ipOf(req));
  }

  @Get('students')
  @ClassRoles('admin', 'super_admin')
  @ClassPermissions('students.manage')
  students(@Query('q') q?: string) {
    return this.profiles.searchStudents(q ?? '');
  }

  @Post('students/:id/allow-name-change')
  @ClassRoles('admin', 'super_admin')
  @ClassPermissions('students.manage')
  allowName(@Param('id') id: string, @Req() req: Request) {
    return this.profiles.allowNameChange(userOf(req), id, ipOf(req));
  }
}
