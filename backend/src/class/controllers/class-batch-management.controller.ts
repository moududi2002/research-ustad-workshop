// backend/src/class/controllers/class-batch-management.controller.ts
//
// Batch Management (Admin / Super Admin with payments.manage): course page
// settings, coupons and participants of every public course batch.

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
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import {
  BatchCouponDto,
  BatchCouponStatusDto,
  BatchSettingsDto,
} from '../dto/class-batch-management.dto';
import { ClassBatchManagementService } from '../services/class-batch-management.service';
import { ClassSessionUser } from '../types/class.types';
import { throttle } from '../utils/rate-limit';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/batch-management')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin')
@ClassPermissions('payments.manage')
export class ClassBatchManagementController {
  constructor(private readonly batches: ClassBatchManagementService) {}

  @Get('options')
  options() {
    return this.batches.options();
  }

  /* ------------------------------------------------------------ settings */

  @Get(':batch/settings')
  settings(@Param('batch') batch: string) {
    return this.batches.settings(batch);
  }

  @Patch(':batch/settings')
  updateSettings(@Param('batch') batch: string, @Body() dto: BatchSettingsDto, @Req() req: Request) {
    return this.batches.updateSettings(userOf(req), batch, dto, ipOf(req));
  }

  /* ------------------------------------------------------------- coupons */

  @Get(':batch/coupons')
  coupons(@Param('batch') batch: string) {
    return this.batches.coupons(batch);
  }

  @Post(':batch/coupons')
  createCoupon(@Param('batch') batch: string, @Body() dto: BatchCouponDto, @Req() req: Request) {
    return this.batches.createCoupon(userOf(req), batch, dto, ipOf(req));
  }

  @Patch(':batch/coupons/:code')
  setCouponStatus(
    @Param('batch') batch: string,
    @Param('code') code: string,
    @Body() dto: BatchCouponStatusDto,
    @Req() req: Request,
  ) {
    return this.batches.setCouponStatus(userOf(req), batch, code, dto.active, ipOf(req));
  }

  /* -------------------------------------------------------- participants */

  @Get(':batch/participants')
  participants(
    @Param('batch') batch: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.batches.participants(batch, {
      page: Number(page),
      limit: Number(limit),
      search,
      status,
    });
  }

  // Keep "stats" above ":id" so it is not read as an ID.
  @Get(':batch/participants/stats')
  stats(@Param('batch') batch: string) {
    return this.batches.stats(batch);
  }

  @Get(':batch/participants/:id')
  participant(@Param('batch') batch: string, @Param('id') id: string) {
    return this.batches.participant(batch, id);
  }

  @Get(':batch/participants/:id/receipt')
  async receipt(
    @Param('batch') batch: string,
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    throttle(`batch-receipt:${userOf(req).id}`, 20, 60_000);

    const file = await this.batches.receipt(userOf(req), batch, id, ipOf(req));

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.setHeader('Content-Length', file.buffer.length);
    // A receipt is personal: never cached by a browser or proxy.
    res.setHeader('Cache-Control', 'no-store');

    return res.send(file.buffer);
  }

  @Post(':batch/participants/:id/confirm')
  @HttpCode(HttpStatus.OK)
  confirm(@Param('batch') batch: string, @Param('id') id: string, @Req() req: Request) {
    return this.batches.confirm(userOf(req), batch, id, ipOf(req));
  }

  @Post(':batch/participants/:id/reminder')
  @HttpCode(HttpStatus.OK)
  reminder(@Param('batch') batch: string, @Param('id') id: string, @Req() req: Request) {
    throttle(`batch-reminder:${userOf(req).id}`, 30, 60_000);

    return this.batches.reminder(userOf(req), batch, id, ipOf(req));
  }

  @Delete(':batch/participants/:id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('batch') batch: string, @Param('id') id: string, @Req() req: Request) {
    return this.batches.remove(userOf(req), batch, id, ipOf(req));
  }

  @Post(':batch/participants/:id/resend-payment-email')
  @HttpCode(HttpStatus.OK)
  resendPaymentEmail(@Param('batch') batch: string, @Param('id') id: string, @Req() req: Request) {
    throttle(`batch-resend:${userOf(req).id}`, 30, 60_000);

    return this.batches.resend(userOf(req), batch, id, 'payment-email', ipOf(req));
  }

  @Post(':batch/participants/:id/resend-enrollment-email')
  @HttpCode(HttpStatus.OK)
  resendEnrollmentEmail(@Param('batch') batch: string, @Param('id') id: string, @Req() req: Request) {
    throttle(`batch-resend:${userOf(req).id}`, 30, 60_000);

    return this.batches.resend(userOf(req), batch, id, 'enrollment-email', ipOf(req));
  }

  @Post(':batch/participants/:id/resend-sms')
  @HttpCode(HttpStatus.OK)
  resendSms(@Param('batch') batch: string, @Param('id') id: string, @Req() req: Request) {
    throttle(`batch-resend:${userOf(req).id}`, 30, 60_000);

    return this.batches.resend(userOf(req), batch, id, 'sms', ipOf(req));
  }
}
