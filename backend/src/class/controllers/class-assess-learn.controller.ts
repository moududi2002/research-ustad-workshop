// backend/src/class/controllers/class-assess-learn.controller.ts
//
// Student side of exams, assignments and results.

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
import { ClassRoles } from '../auth/class-roles.decorator';
import { ExamAnswersDto, ExamEventsDto, SaveDraftDto, SubmitAssignmentDto } from '../dto/class-academic.dto';
import { ClassAssignmentsService } from '../services/class-assignments.service';
import { ClassExamsService } from '../services/class-exams.service';
import { ClassResultsService } from '../services/class-results.service';
import { AssignmentIdPipe, BatchIdPipe, ClassLinkNamesService, ExamIdPipe } from '../services/class-link-names.service';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;

@Controller('class/learn')
@UseGuards(ClassAuthGuard)
@ClassRoles('student')
export class ClassAssessLearnController {
  constructor(
    private readonly exams: ClassExamsService,
    private readonly assignments: ClassAssignmentsService,
    private readonly results: ClassResultsService,
    private readonly names: ClassLinkNamesService,
  ) {}

  // The names for the links on the result page.
  private async withNames<T extends { exam: { id: string; batchId: string } }>(result: T) {
    const [exams, batches] = await Promise.all([this.names.examNames(), this.names.batchNames()]);

    return {
      ...result,
      exam: {
        ...result.exam,
        slug: exams.get(result.exam.id),
        batchSlug: batches.get(result.exam.batchId),
      },
    };
  }

  /* -------------------------------------------------------------- exams */

  @Get('batches/:batchId/exams')
  async examList(@Param('batchId', BatchIdPipe) batchId: string, @Req() req: Request) {
    const [rows, names] = await Promise.all([
      this.exams.studentList(userOf(req), toObjectId(batchId, 'Batch')),
      this.names.examNames(),
    ]);

    return { rows: rows.map((row) => ({ ...row, slug: names.get(row.id) })) };
  }

  @Post('exams/:id/start')
  start(@Param('id', ExamIdPipe) id: string, @Req() req: Request) {
    return this.exams.start(userOf(req), id);
  }

  @Put('exams/:id/answers')
  save(
    @Param('id') id: string,
    @Body() dto: ExamAnswersDto,
    @Req() req: Request,
  ) {
    return this.exams.saveAnswers(userOf(req), id, dto.answers);
  }

  // The browser reports leaving the page, copy and paste (exams with monitoring).
  @Post('exams/:id/events')
  events(
    @Param('id') id: string,
    @Body() dto: ExamEventsDto,
    @Req() req: Request,
  ) {
    return this.exams.recordEvents(userOf(req), id, dto.events);
  }

  @Post('exams/:id/submit')
  async submit(
    @Param('id') id: string,
    @Body() dto: ExamAnswersDto,
    @Req() req: Request,
  ) {
    return this.withNames(await this.exams.submit(userOf(req), id, dto.answers));
  }

  @Get('exams/:id/result')
  async result(@Param('id', ExamIdPipe) id: string, @Req() req: Request) {
    return this.withNames(await this.exams.result(userOf(req), id));
  }

  /* -------------------------------------------------------- assignments */

  @Get('batches/:batchId/assignments')
  async assignmentList(@Param('batchId', BatchIdPipe) batchId: string, @Req() req: Request) {
    const [rows, names] = await Promise.all([
      this.assignments.studentList(userOf(req), toObjectId(batchId, 'Batch')),
      this.names.assignmentNames(),
    ]);

    return { rows: rows.map((row) => ({ ...row, slug: names.get(row.id) })) };
  }

  @Get('assignments/:id')
  async assignment(@Param('id', AssignmentIdPipe) id: string, @Req() req: Request) {
    const [{ assignment }, names, batches] = await Promise.all([
      this.assignments.studentGet(userOf(req), id),
      this.names.assignmentNames(),
      this.names.batchNames(),
    ]);

    return {
      assignment: { ...assignment, slug: names.get(id), batchSlug: batches.get(assignment.batchId) },
    };
  }

  // Saves a part of a section; nothing is handed in yet.
  @Put('assignments/:id/draft')
  saveDraft(@Param('id') id: string, @Body() dto: SaveDraftDto, @Req() req: Request) {
    return this.assignments.saveDraft(userOf(req), id, dto);
  }

  @Post('assignments/:id/submit')
  submitAssignment(
    @Param('id') id: string,
    @Body() dto: SubmitAssignmentDto,
    @Req() req: Request,
  ) {
    return this.assignments.submit(userOf(req), id, dto);
  }

  /* ------------------------------------------------------------ results */

  @Get('batches/:batchId/results')
  myResults(@Param('batchId', BatchIdPipe) batchId: string, @Req() req: Request) {
    return this.results.myResults(userOf(req), toObjectId(batchId, 'Batch'));
  }
}