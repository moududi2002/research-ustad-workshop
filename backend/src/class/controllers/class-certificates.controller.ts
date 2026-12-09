// backend/src/class/controllers/class-certificates.controller.ts
//
// Certificates.
//  - class/certificates        Admin / Super Admin (certificates.manage)
//  - class/learn/certificates  the student's own certificates
//
// PDFs are drawn on request and sent straight back. Nothing is stored.

import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';

import { CertificatePdfService } from '../../certificates/certificate-pdf.service';
import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import { IssueCertificatesDto, RevokeCertificateDto } from '../dto/class-certificate.dto';
import { ClassCertificatesService } from '../services/class-certificates.service';
import { ClassSessionUser } from '../types/class.types';
import { throttle } from '../utils/rate-limit';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

async function sendPdf(
  res: Response,
  pdf: CertificatePdfService,
  input: ReturnType<ClassCertificatesService['pdfInput']>,
  download: boolean,
) {
  const buffer = await pdf.render(input);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${download ? 'attachment' : 'inline'}; filename="${input.certificateId}.pdf"`,
  );
  // Rendered fresh each time, never cached by the browser or a proxy.
  res.setHeader('Cache-Control', 'no-store');

  return res.send(buffer);
}

/* ------------------------------------------------------------------ admin */

@Controller('class/certificates')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin')
@ClassPermissions('certificates.manage')
export class ClassCertificatesController {
  constructor(
    private readonly certificates: ClassCertificatesService,
    private readonly pdf: CertificatePdfService,
  ) {}

  @Get('batches')
  batches(@Req() req: Request) {
    return this.certificates.batches(userOf(req));
  }

  @Get('batches/:batchId/students')
  students(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.certificates.students(userOf(req), batchId);
  }

  @Get('batches/:batchId')
  list(@Param('batchId') batchId: string, @Req() req: Request) {
    return this.certificates.list(userOf(req), batchId);
  }

  @Post('batches/:batchId/issue')
  issue(
    @Param('batchId') batchId: string,
    @Body() dto: IssueCertificatesDto,
    @Req() req: Request,
  ) {
    return this.certificates.issue(userOf(req), batchId, dto, ipOf(req));
  }

  @Post(':id/retry')
  retry(@Param('id') id: string, @Req() req: Request) {
    return this.certificates.retry(userOf(req), id, ipOf(req));
  }

  @Patch(':id/revoke')
  revoke(@Param('id') id: string, @Body() dto: RevokeCertificateDto, @Req() req: Request) {
    return this.certificates.revoke(userOf(req), id, dto.reason, ipOf(req));
  }

  @Patch(':id/restore')
  restore(@Param('id') id: string, @Req() req: Request) {
    return this.certificates.restore(userOf(req), id, ipOf(req));
  }

  @Get(':id/pdf')
  async pdfFile(
    @Param('id') id: string,
    @Query('download') download: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const user = userOf(req);

    throttle(`cert-pdf:${user.id}`, 30, 60_000);

    const { input } = await this.certificates.adminPdfSource(user, id);

    return sendPdf(res, this.pdf, input, download === '1');
  }
}

/* ---------------------------------------------------------------- student */

@Controller('class/learn/certificates')
@UseGuards(ClassAuthGuard)
@ClassRoles('student')
export class ClassCertificatesLearnController {
  constructor(
    private readonly certificates: ClassCertificatesService,
    private readonly pdf: CertificatePdfService,
  ) {}

  @Get()
  mine(@Req() req: Request) {
    return this.certificates.mine(userOf(req));
  }

  @Get(':certificateId/pdf')
  async pdfFile(
    @Param('certificateId') certificateId: string,
    @Query('download') download: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const user = userOf(req);

    throttle(`cert-pdf:${user.id}`, 30, 60_000);

    const { input } = await this.certificates.minePdfSource(user, certificateId);

    return sendPdf(res, this.pdf, input, download === '1');
  }
}