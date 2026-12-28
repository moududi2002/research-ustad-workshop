// backend/src/class/controllers/class-assess.controller.ts
//
// Exams, assignments and results for Admin / Teacher.
//   exams.manage       -> exams
//   assignments.manage -> assignments (create, edit, list submissions)
//   evaluation.manage  -> grading + gradebook

import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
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
  CancelSubmissionDto,
  CreateAssignmentDto,
  CreateExamDto,
  GradeExamAttemptDto,
  GradeSubmissionDto,
  ReturnSubmissionDto,
  UpdateAssignmentDto,
  UpdateExamDto,
} from '../dto/class-academic.dto';
import { ClassAssignmentsService } from '../services/class-assignments.service';
import { ClassBatchAccessService } from '../services/class-batch-access.service';
import { ClassExamsService } from '../services/class-exams.service';
import { ClassResultsService } from '../services/class-results.service';
import { AssignmentIdPipe, ClassLinkNamesService } from '../services/class-link-names.service';
import { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

// The batch picker is shared with attendance and notices.
const ASSESS_PERMISSIONS = [
  'exams.manage',
  'assignments.manage',
  'evaluation.manage',
  'attendance.manage',
  'announcements.manage',
];

@Controller('class/assess')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin', 'teacher')
export class ClassAssessController {
  constructor(
    private readonly exams: ClassExamsService,
    private readonly assignments: ClassAssignmentsService,
    private readonly results: ClassResultsService,
    private readonly access: ClassBatchAccessService,
    private readonly names: ClassLinkNamesService,
  ) {}

  // Any of these permissions is enough to pick a batch.
  @Get('batches')
  batches(@Req() req: Request) {
    const user = userOf(req);
    const allowed =
      user.role === 'super_admin' ||
      user.permissions.some((p) => ASSESS_PERMISSIONS.includes(p));

    if (!allowed) throw new ForbiddenException('You do not have permission.');

    return this.access.batchOptions(user);
  }

  /* -------------------------------------------------------------- exams */

  @Get('batches/:batchId/exams')
  @ClassPermissions('exams.manage')
  listExams(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.exams.list(userOf(req), batchId);
  }

  @Post('batches/:batchId/exams')
  @ClassPermissions('exams.manage')
  createExam(
    @Param('batchId') batchId: string,
    @Body() dto: CreateExamDto,
    @Req() req: Request,
  ) {
    return this.exams.create(userOf(req), batchId, dto, ipOf(req));
  }

  @Get('exams/:id')
  @ClassPermissions('exams.manage')
  getExam(@Param('id') id: string, @Req() req: Request) {
    return this.exams.get(userOf(req), id);
  }

  @Patch('exams/:id')
  @ClassPermissions('exams.manage')
  updateExam(
    @Param('id') id: string,
    @Body() dto: UpdateExamDto,
    @Req() req: Request,
  ) {
    return this.exams.update(userOf(req), id, dto, ipOf(req));
  }

  @Delete('exams/:id')
  @ClassPermissions('exams.manage')
  removeExam(@Param('id') id: string, @Req() req: Request) {
    return this.exams.remove(userOf(req), id, ipOf(req));
  }

  @Get('exams/:id/attempts')
  @ClassPermissions('exams.manage')
  attempts(@Param('id') id: string, @Req() req: Request) {
    return this.exams.attempts(userOf(req), id);
  }

  // Reading and marking the answers of one student is evaluation.
  @Get('exams/:id/attempts/:userId')
  @ClassPermissions('evaluation.manage')
  attemptDetail(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Req() req: Request,
  ) {
    return this.exams.attemptDetail(userOf(req), id, userId);
  }

  @Patch('exams/:id/attempts/:userId/grade')
  @ClassPermissions('evaluation.manage')
  gradeAttempt(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body() dto: GradeExamAttemptDto,
    @Req() req: Request,
  ) {
    return this.exams.grade(userOf(req), id, userId, dto, ipOf(req));
  }

  /* -------------------------------------------------------- assignments */

  @Get('batches/:batchId/assignments')
  @ClassPermissions('assignments.manage')
  async listAssignments(@Param('batchId') batchId: string, @Req() req: Request) {
    const [data, names] = await Promise.all([
      this.assignments.list(userOf(req), batchId),
      this.names.assignmentNames(),
    ]);

    return { ...data, rows: data.rows.map((row) => ({ ...row, slug: names.get(row.id) })) };
  }

  @Post('batches/:batchId/assignments')
  @ClassPermissions('assignments.manage')
  createAssignment(
    @Param('batchId') batchId: string,
    @Body() dto: CreateAssignmentDto,
    @Req() req: Request,
  ) {
    return this.assignments.create(userOf(req), batchId, dto, ipOf(req));
  }

  @Patch('assignments/:id')
  @ClassPermissions('assignments.manage')
  updateAssignment(
    @Param('id') id: string,
    @Body() dto: UpdateAssignmentDto,
    @Req() req: Request,
  ) {
    return this.assignments.update(userOf(req), id, dto, ipOf(req));
  }

  @Delete('assignments/:id')
  @ClassPermissions('assignments.manage')
  removeAssignment(@Param('id') id: string, @Req() req: Request) {
    return this.assignments.remove(userOf(req), id, ipOf(req));
  }

  // Reading and grading submissions belongs to evaluation.
  @Get('assignments/:id/submissions')
  @ClassPermissions('evaluation.manage')
  async submissions(@Param('id', AssignmentIdPipe) id: string, @Req() req: Request) {
    const [data, names] = await Promise.all([
      this.assignments.submissions(userOf(req), id),
      this.names.assignmentNames(),
    ]);

    return { ...data, assignment: { ...data.assignment, slug: names.get(id) } };
  }

  @Patch('submissions/:id/grade')
  @ClassPermissions('evaluation.manage')
  grade(
    @Param('id') id: string,
    @Body() dto: GradeSubmissionDto,
    @Req() req: Request,
  ) {
    return this.assignments.grade(userOf(req), id, dto, ipOf(req));
  }

  @Post('submissions/:id/return')
  @ClassPermissions('evaluation.manage')
  returnSubmission(
    @Param('id') id: string,
    @Body() dto: ReturnSubmissionDto,
    @Req() req: Request,
  ) {
    return this.assignments.returnSubmission(userOf(req), id, dto, ipOf(req));
  }

  @Post('submissions/:id/cancel')
  @ClassPermissions('evaluation.manage')
  cancelSubmission(
    @Param('id') id: string,
    @Body() dto: CancelSubmissionDto,
    @Req() req: Request,
  ) {
    return this.assignments.cancelSubmission(userOf(req), id, dto, ipOf(req));
  }

  @Post('submissions/:id/restore')
  @ClassPermissions('evaluation.manage')
  restoreSubmission(@Param('id') id: string, @Req() req: Request) {
    return this.assignments.restoreSubmission(userOf(req), id, ipOf(req));
  }

  /* ------------------------------------------------------------ results */

  @Get('batches/:batchId/gradebook')
  @ClassPermissions('evaluation.manage')
  gradebook(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.results.gradebook(userOf(req), batchId);
  }
}