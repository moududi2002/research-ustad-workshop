// backend/src/class/controllers/class-performance.controller.ts
//
// Performance history and the result PDF: for the student (their own) and
// for teachers / admins (the students of their batches).

import { Controller, Get, Param, Req, Res, StreamableFile, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import { ClassPerformanceService } from '../services/class-performance.service';
import { ClassResultPdfService } from '../services/class-result-pdf.service';
import { BatchIdPipe } from '../services/class-link-names.service';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import { contentDisposition, safeFileName } from '../utils/class-file-helpers';
import { throttle } from '../utils/rate-limit';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;

// Making a PDF is heavy: a few per person every ten minutes.
const PDF_LIMIT = 10;
const PDF_WINDOW_MS = 10 * 60 * 1000;

function pdfResponse(res: Response, buffer: Buffer, name: string) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');

  return new StreamableFile(buffer, {
    type: 'application/pdf',
    length: buffer.length,
    disposition: contentDisposition(safeFileName(name, 'pdf'), false),
  });
}

@Controller('class/learn')
@UseGuards(ClassAuthGuard)
@ClassRoles('student')
export class ClassPerformanceLearnController {
  constructor(
    private readonly performance: ClassPerformanceService,
    private readonly pdf: ClassResultPdfService,
  ) {}

  @Get('performance')
  mine(@Req() req: Request) {
    return this.performance.mine(userOf(req));
  }

  @Get('batches/:batchId/result.pdf')
  async resultPdf(
    @Param('batchId', BatchIdPipe) batchId: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = userOf(req);

    throttle(`result-pdf:${user.id}`, PDF_LIMIT, PDF_WINDOW_MS);

    const data = await this.performance.mineInBatch(user, toObjectId(batchId, 'Batch'));
    const buffer = await this.pdf.render(data);

    return pdfResponse(res, buffer, `Result ${data.batch.code}`);
  }
}

@Controller('class/assess')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin', 'teacher')
export class ClassPerformanceController {
  constructor(
    private readonly performance: ClassPerformanceService,
    private readonly pdf: ClassResultPdfService,
  ) {}

  @Get('batches/:batchId/students/:userId/performance')
  @ClassPermissions('evaluation.manage')
  student(
    @Param('batchId') batchId: string,
    @Param('userId') userId: string,
    @Req() req: Request,
  ) {
    return this.performance.ofStudent(userOf(req), batchId, userId);
  }

  @Get('batches/:batchId/students/:userId/result.pdf')
  @ClassPermissions('evaluation.manage')
  async resultPdf(
    @Param('batchId') batchId: string,
    @Param('userId') userId: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = userOf(req);

    throttle(`result-pdf:${user.id}`, PDF_LIMIT * 3, PDF_WINDOW_MS);

    const data = await this.performance.ofStudent(user, batchId, userId);
    const buffer = await this.pdf.render(data);

    return pdfResponse(res, buffer, `Result ${data.student.studentId ?? data.student.fullName} ${data.batch.code}`);
  }
}