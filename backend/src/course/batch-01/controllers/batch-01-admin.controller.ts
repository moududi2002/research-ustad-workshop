// backend/src/course/batch-01/controllers/batch-01-admin.controller.ts

import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
  Delete,
} from '@nestjs/common';

import { Response } from 'express';

import { JwtAuthGuard } from '../../../auth/jwt-auth.guard';
import { Batch01AdminService } from '../services/batch-01-admin.service';

@Controller('course/batch-01/admin')
@UseGuards(JwtAuthGuard)
export class Batch01AdminController {
  constructor(
    private readonly adminService: Batch01AdminService,
  ) {}

  @Get('participants')
  async participants(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.adminService.getParticipants({
      page: Number(page),
      limit: Number(limit),
      search,
      status,
    });
  }

    // Same response shape as the Course-1 admin list: { rows, total, page, pageSize, overview }.
  @Get('participant-records')
  async participantRecords(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.adminService.getParticipantRecords({
      page: Number(page),
      limit: Number(limit),
      search,
      status,
    });
  }

  // Admin payment-receipt PDF for a confirmed Batch-01 participant.
  @Get('participants/:id/receipt')
  async receipt(
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const { buffer, filename } =
      await this.adminService.generateReceipt(id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`,
    );
    res.setHeader('Content-Length', buffer.length);

    return res.send(buffer);
  }

  // Keep "stats" above ":id" so it is not treated as an ID.
  @Get('participants/stats')
  async stats() {
    return this.adminService.getStats();
  }

  @Get('participants/:id')
  async participant(@Param('id') id: string) {
    return this.adminService.getParticipant(id);
  }

  @Post('participants/:id/confirm')
  @HttpCode(HttpStatus.OK)
  async confirm(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.adminService.confirmEnrollment(
      id,
      String(req.user?.id || ''),
    );
  }

  // Payment reminder (email + SMS) for unpaid registrations
  @Post('participants/:id/reminder')
  @HttpCode(HttpStatus.OK)
  async reminder(@Param('id') id: string) {
    return this.adminService.sendReminder(id);
  }

  // Permanently delete a registration (archived for audit)
  @Delete('participants/:id')
  @HttpCode(HttpStatus.OK)
  async remove(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.adminService.deleteParticipant(
      id,
      String(req.user?.id || ''),
    );
  }

  @Post('participants/:id/resend-payment-email')
  @HttpCode(HttpStatus.OK)
  async resendPaymentEmail(@Param('id') id: string) {
    return this.adminService.resendPaymentEmail(id);
  }

  @Post('participants/:id/resend-enrollment-email')
  @HttpCode(HttpStatus.OK)
  async resendEnrollmentEmail(@Param('id') id: string) {
    return this.adminService.resendEnrollmentEmail(id);
  }

  @Post('participants/:id/resend-sms')
  @HttpCode(HttpStatus.OK)
  async resendSms(@Param('id') id: string) {
    return this.adminService.resendSms(id);
  }
}