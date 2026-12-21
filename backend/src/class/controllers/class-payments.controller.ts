// backend/src/class/controllers/class-payments.controller.ts
//
// Payments: Admin / Super Admin with payments.manage, and the student's own
// payment and receipt.

import { Controller, Get, Param, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import { ClassPaymentsService, PAYMENT_BATCHES } from '../services/class-payments.service';
import { ClassSessionUser } from '../types/class.types';
import { throttle } from '../utils/rate-limit';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

function sendPdf(res: Response, file: { buffer: Buffer; filename: string }) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
  res.setHeader('Content-Length', file.buffer.length);
  // A receipt is personal: never cached by a browser or proxy.
  res.setHeader('Cache-Control', 'no-store');

  return res.send(file.buffer);
}

/* ------------------------------------------------------------- admin */

@Controller('class/payments')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin')
@ClassPermissions('payments.manage')
export class ClassPaymentsController {
  constructor(private readonly payments: ClassPaymentsService) {}

  @Get('batches')
  batches() {
    return PAYMENT_BATCHES;
  }

  @Get('overview')
  overview(@Query('env') env?: string, @Query('batch') batch?: string) {
    return this.payments.overview(env, batch);
  }

  @Get()
  list(
    @Query('batch') batch?: string,
    @Query('status') status?: string,
    @Query('env') env?: string,
    @Query('lms') lms?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.payments.list({
      batch,
      status,
      env,
      lms,
      search,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  // Keep "export" above ":id" so it is not read as an ID.
  @Get('export')
  export(
    @Req() req: Request,
    @Query('batch') batch?: string,
    @Query('status') status?: string,
    @Query('env') env?: string,
    @Query('lms') lms?: string,
    @Query('search') search?: string,
  ) {
    throttle(`payment-export:${userOf(req).id}`, 6, 60_000);

    return this.payments.exportRows(userOf(req), { batch, status, env, lms, search }, ipOf(req));
  }

  @Get(':id/receipt')
  async receipt(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
    @Query('batch') batch?: string,
  ) {
    throttle(`payment-receipt:${userOf(req).id}`, 20, 60_000);

    return sendPdf(res, await this.payments.adminReceipt(userOf(req), id, ipOf(req), batch));
  }
}

/* ----------------------------------------------------------- student */

@Controller('class/learn/payments')
@UseGuards(ClassAuthGuard)
@ClassRoles('student')
export class ClassPaymentsLearnController {
  constructor(private readonly payments: ClassPaymentsService) {}

  @Get()
  mine(@Req() req: Request) {
    return this.payments.mine(userOf(req));
  }

  @Get(':id/receipt')
  async receipt(@Param('id') id: string, @Req() req: Request, @Res() res: Response) {
    // A receipt is rendered with a headless browser, so keep it modest.
    throttle(`my-receipt:${userOf(req).id}`, 6, 60_000);

    return sendPdf(res, await this.payments.mineReceipt(userOf(req), id));
  }
}