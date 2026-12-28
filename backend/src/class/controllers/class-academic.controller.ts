// backend/src/class/controllers/class-academic.controller.ts
//
// Admin side: courses, batches, modules, classes, enrollment.

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import {
  CreateBatchDto,
  CreateCourseDto,
  CreateModuleDto,
  CreateSessionDto,
  EnrollStudentsDto,
  ReorderDto,
  UpdateBatchDto,
  UpdateCourseDto,
  UpdateEnrollmentDto,
  UpdateModuleDto,
  UpdateSessionDto,
} from '../dto/class-academic.dto';
import { ClassCoursesService } from '../services/class-courses.service';
import { ClassCurriculumService } from '../services/class-curriculum.service';
import { ClassEnrollmentsService } from '../services/class-enrollments.service';
import { BatchIdPipe, ClassLinkNamesService } from '../services/class-link-names.service';
import { ClassSessionUser } from '../types/class.types';

const actorOf = (req: Request) =>
  (req as any).classUser as ClassSessionUser;

const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/academic')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin')
export class ClassAcademicController {
  constructor(
    private readonly courses: ClassCoursesService,
    private readonly curriculum: ClassCurriculumService,
    private readonly enrollments: ClassEnrollmentsService,
    private readonly names: ClassLinkNamesService,
  ) {}

  /* ---------------------------------------------------------- courses */

  @Get('courses')
  @ClassPermissions('courses.manage')
  listCourses() {
    return this.courses.listCourses();
  }

  @Post('courses')
  @ClassPermissions('courses.manage')
  createCourse(@Body() dto: CreateCourseDto, @Req() req: Request) {
    return this.courses.createCourse(dto, actorOf(req), ipOf(req));
  }

  @Patch('courses/:id')
  @ClassPermissions('courses.manage')
  updateCourse(
    @Param('id') id: string,
    @Body() dto: UpdateCourseDto,
    @Req() req: Request,
  ) {
    return this.courses.updateCourse(id, dto, actorOf(req), ipOf(req));
  }

  @Delete('courses/:id')
  @ClassPermissions('courses.manage')
  deleteCourse(@Param('id') id: string, @Req() req: Request) {
    return this.courses.deleteCourse(id, actorOf(req), ipOf(req));
  }

  /* ---------------------------------------------------------- batches */

  @Get('batches')
  @ClassPermissions('courses.manage')
  async listBatches(@Query('courseId') courseId?: string) {
    const [data, names] = await Promise.all([
      this.courses.listBatches(courseId),
      this.names.batchNames(),
    ]);

    return { ...data, rows: data.rows.map((row) => ({ ...row, slug: names.get(row.id) })) };
  }

  @Post('batches')
  @ClassPermissions('courses.manage')
  createBatch(@Body() dto: CreateBatchDto, @Req() req: Request) {
    return this.courses.createBatch(dto, actorOf(req), ipOf(req));
  }

  @Patch('batches/:id')
  @ClassPermissions('courses.manage')
  updateBatch(
    @Param('id') id: string,
    @Body() dto: UpdateBatchDto,
    @Req() req: Request,
  ) {
    return this.courses.updateBatch(id, dto, actorOf(req), ipOf(req));
  }

  @Delete('batches/:id')
  @ClassPermissions('courses.manage')
  deleteBatch(@Param('id') id: string, @Req() req: Request) {
    return this.courses.deleteBatch(id, actorOf(req), ipOf(req));
  }

  @Get('teachers')
  @ClassPermissions('courses.manage')
  teachers() {
    return this.courses.listTeachers();
  }

  /* ------------------------------------------------ curriculum / classes */

  @Get('batches/:id/curriculum')
  @ClassPermissions('courses.manage')
  async batchCurriculum(@Param('id', BatchIdPipe) id: string) {
    const [data, names] = await Promise.all([
      this.curriculum.batchCurriculum(id),
      this.names.batchNames(),
    ]);

    return { ...data, batch: { ...data.batch, slug: names.get(id) } };
  }

  @Post('courses/:courseId/modules')
  @ClassPermissions('courses.manage')
  createModule(
    @Param('courseId') courseId: string,
    @Body() dto: CreateModuleDto,
    @Req() req: Request,
  ) {
    return this.curriculum.createModule(courseId, dto, actorOf(req), ipOf(req));
  }

  @Post('courses/:courseId/modules/reorder')
  @HttpCode(HttpStatus.OK)
  @ClassPermissions('courses.manage')
  reorderModules(
    @Param('courseId') courseId: string,
    @Body() dto: ReorderDto,
    @Req() req: Request,
  ) {
    return this.curriculum.reorderModules(
      courseId,
      dto.ids,
      actorOf(req),
      ipOf(req),
    );
  }

  @Patch('modules/:id')
  @ClassPermissions('courses.manage')
  updateModule(
    @Param('id') id: string,
    @Body() dto: UpdateModuleDto,
    @Req() req: Request,
  ) {
    return this.curriculum.updateModule(id, dto, actorOf(req), ipOf(req));
  }

  @Delete('modules/:id')
  @ClassPermissions('courses.manage')
  deleteModule(@Param('id') id: string, @Req() req: Request) {
    return this.curriculum.deleteModule(id, actorOf(req), ipOf(req));
  }

  @Post('batches/:batchId/sessions')
  @ClassPermissions('courses.manage')
  createSession(
    @Param('batchId') batchId: string,
    @Body() dto: CreateSessionDto,
    @Req() req: Request,
  ) {
    return this.curriculum.createSession(batchId, dto, actorOf(req), ipOf(req));
  }

  @Post('batches/:batchId/modules/:moduleId/sessions/reorder')
  @HttpCode(HttpStatus.OK)
  @ClassPermissions('courses.manage')
  reorderSessions(
    @Param('batchId') batchId: string,
    @Param('moduleId') moduleId: string,
    @Body() dto: ReorderDto,
    @Req() req: Request,
  ) {
    return this.curriculum.reorderSessions(
      batchId,
      moduleId,
      dto.ids,
      actorOf(req),
      ipOf(req),
    );
  }

  @Patch('sessions/:id')
  @ClassPermissions('courses.manage')
  updateSession(
    @Param('id') id: string,
    @Body() dto: UpdateSessionDto,
    @Req() req: Request,
  ) {
    return this.curriculum.updateSession(id, dto, actorOf(req), ipOf(req));
  }

  @Delete('sessions/:id')
  @ClassPermissions('courses.manage')
  deleteSession(@Param('id') id: string, @Req() req: Request) {
    return this.curriculum.deleteSession(id, actorOf(req), ipOf(req));
  }

  /* ------------------------------------------------------- enrollment */

  @Get('enrollments')
  @ClassPermissions('students.manage')
  listEnrollments(
    @Query('batchId') batchId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.enrollments.list({
      batchId,
      status,
      search,
      page: Number(page),
      limit: Number(limit),
    });
  }

  @Get('students')
  @ClassPermissions('students.manage')
  searchStudents(
    @Query('search') search?: string,
    @Query('batchId') batchId?: string,
  ) {
    return this.enrollments.searchStudents(search ?? '', batchId);
  }

  @Post('enrollments')
  @HttpCode(HttpStatus.OK)
  @ClassPermissions('students.manage')
  enroll(@Body() dto: EnrollStudentsDto, @Req() req: Request) {
    return this.enrollments.enroll(
      dto.batchId,
      dto.userIds,
      actorOf(req),
      ipOf(req),
    );
  }

  @Post('batches/:batchId/sync-students')
  @HttpCode(HttpStatus.OK)
  @ClassPermissions('students.manage')
  syncStudents(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.enrollments.syncAllStudents(batchId, actorOf(req), ipOf(req));
  }

  @Patch('enrollments/:id')
  @ClassPermissions('students.manage')
  updateEnrollment(
    @Param('id') id: string,
    @Body() dto: UpdateEnrollmentDto,
    @Req() req: Request,
  ) {
    return this.enrollments.updateStatus(id, dto.status, actorOf(req), ipOf(req));
  }

  @Delete('enrollments/:id')
  @ClassPermissions('students.manage')
  removeEnrollment(@Param('id') id: string, @Req() req: Request) {
    return this.enrollments.remove(id, actorOf(req), ipOf(req));
  }
}