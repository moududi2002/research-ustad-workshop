
// backend/src/course/batch-01/services/batch-01-admin.service.ts

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Collection, ObjectId } from 'mongodb';

import { Batch01DatabaseService } from '../database/batch-01-database.service';

import {
  BATCH_01_COURSE_ID,
  BATCH_01_DEFAULTS,
} from '../config/batch-01.defaults';

import { Batch01NotificationService } from './batch-01-notification.service';
import { Batch01ConfirmationService } from './batch-01-confirmation.service';
import { Batch01PaymentService } from './batch-01-payment.service';
import { PaymentReceiptsService } from 'src/payment-receipts/payment-receipts.service';

@Injectable()
export class Batch01AdminService {
  constructor(
    private readonly databaseService: Batch01DatabaseService,
    private readonly notificationService: Batch01NotificationService,
    private readonly confirmationService: Batch01ConfirmationService,
    private readonly paymentService: Batch01PaymentService,
    private readonly receiptService: PaymentReceiptsService,
  ) {}

  private get registrations(): Collection<any> {
    return this.databaseService
      .getDb()
      .collection('batch_01_registrations');
  }

  private validateId(id: string): ObjectId {
    if (!ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid participant ID');
    }

    return new ObjectId(id);
  }

  private async findParticipantById(id: string) {
    const participant = await this.registrations.findOne(
      {
        _id: this.validateId(id),
        courseId: BATCH_01_COURSE_ID,
      },
      {
        projection: {
          accessHash: 0,
          resumeOtpHash: 0,
        },
      },
    );

    if (!participant) {
      throw new NotFoundException('Participant not found');
    }

    return participant;
  }

  async getParticipants(query: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

    const filter: Record<string, any> = {
      courseId: BATCH_01_COURSE_ID,
    };

    if (query.status && query.status !== 'all') {
      const allowedStatuses = [
        'draft',
        'initiating',
        'pending',
        'paid',
        'confirmed',
      ];

      if (!allowedStatuses.includes(query.status)) {
        throw new BadRequestException('Invalid registration status');
      }

      filter.status = query.status;
    }

    const search = String(query.search || '').trim();

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');

      filter.$or = [
        { fullName: regex },
        { email: regex },
        { whatsapp: regex },
        { registrationId: regex },
        { transactionId: regex },
        { invoiceNumber: regex },
        { universityName: regex },
      ];
    }

    const [total, records] = await Promise.all([
      this.registrations.countDocuments(filter),

      this.registrations
        .find(filter, {
          projection: {
            accessHash: 0,
            resumeOtpHash: 0,
          },
        })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
    ]);

    return {
      success: true,
      data: records,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

    /**
   * Course-1 style list used by /admin/batch-01/participants:
   * { rows, total, page, pageSize, overview }.
   */
  async getParticipantRecords(query: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

    const filter: Record<string, any> = {
      courseId: BATCH_01_COURSE_ID,
    };

    if (query.status && query.status !== 'all') {
      const allowedStatuses = ['draft', 'initiating', 'pending', 'paid', 'confirmed'];

      if (!allowedStatuses.includes(query.status)) {
        throw new BadRequestException('Invalid registration status');
      }

      filter.status = query.status;
    }

    const search = String(query.search || '').trim().slice(0, 80);

    if (search) {
      const regex = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i',
      );

      filter.$or = [
        { fullName: regex },
        { email: regex },
        { whatsapp: regex },
        { registrationId: regex },
        { transactionId: regex },
        { invoiceNumber: regex },
        { universityName: regex },
      ];
    }

    const [records, total, summary] = await Promise.all([
      this.registrations
        .find(filter, { projection: { accessHash: 0, resumeOtpHash: 0 } })
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),

      this.registrations.countDocuments(filter),

      this.registrations
        .aggregate([
          { $match: { courseId: BATCH_01_COURSE_ID } },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              awaitingPayment: {
                $sum: {
                  $cond: [{ $in: ['$status', ['pending', 'initiating']] }, 1, 0],
                },
              },
              paid: {
                $sum: {
                  $cond: [{ $in: ['$status', ['paid', 'confirmed']] }, 1, 0],
                },
              },
              confirmed: {
                $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
              },
              revenue: {
                $sum: {
                  $cond: [{ $in: ['$status', ['paid', 'confirmed']] }, '$amount', 0],
                },
              },
            },
          },
        ])
        .next(),
    ]);

    return {
      page,
      pageSize: limit,
      total,
      overview: {
        total: summary?.total || 0,
        awaitingPayment: summary?.awaitingPayment || 0,
        paid: summary?.paid || 0,
        confirmed: summary?.confirmed || 0,
        revenue: summary?.revenue || 0,
      },
      rows: records.map((r: any) => ({
        id: r._id.toHexString(),
        registrationId: r.registrationId,
        fullName: r.fullName,
        email: r.email,
        whatsapp: r.whatsapp,
        academicStatus: r.academicStatus,
        universityName: r.universityName,
        department: r.department,
        researchLevel: r.researchLevel,
        higherStudyInterest: r.higherStudyInterest,
        preferredCountry: r.preferredCountry,
        registrationSource: r.registrationSource,
        status: r.status,
        amount: r.amount,
        originalAmount: r.originalAmount,
        couponCode: r.couponCode || null,
        discountAmount: r.discountAmount || 0,
        environment: r.environment,
        invoiceNumber: r.invoiceNumber || null,
        transactionId: r.transactionId || null,
        paymentMethod: r.paymentMethod || null,
        paidAt: r.paidAt || null,
        confirmedAt: r.confirmedAt || null,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        notifications: r.notifications,
        deviceInfo: r.deviceInfo || null,
        reminder: r.reminder || null,
      })),
    };
  }

  // Admin receipt PDF (Batch-01 records live in batch_01_registrations).
  async generateReceipt(id: string) {
    const participant = await this.findParticipantById(id);

    if (participant.status !== 'confirmed') {
      throw new ConflictException(
        'Payment receipt is available after enrollment confirmation',
      );
    }

    const buffer = await this.receiptService.generatePdf({
      ...participant,
      courseName: BATCH_01_DEFAULTS.courseName,
      batchName: BATCH_01_DEFAULTS.batchName,
    } as any);

    return {
      buffer,
      filename: `Research-Ustad-Receipt-${participant.registrationId}.pdf`,
    };
  }

  async getParticipant(id: string) {
    const participant = await this.findParticipantById(id);

    return {
      success: true,
      data: participant,
    };
  }

  async getStats() {
    const courseFilter = {
      courseId: BATCH_01_COURSE_ID,
    };

    const [
      total,
      draft,
      pending,
      paid,
      confirmed,
      revenue,
    ] = await Promise.all([
      this.registrations.countDocuments(courseFilter),

      this.registrations.countDocuments({
        ...courseFilter,
        status: 'draft',
      }),

      this.registrations.countDocuments({
        ...courseFilter,
        status: { $in: ['pending', 'initiating'] },
      }),

      this.registrations.countDocuments({
        ...courseFilter,
        status: 'paid',
      }),

      this.registrations.countDocuments({
        ...courseFilter,
        status: 'confirmed',
      }),

      this.registrations
        .aggregate([
          {
            $match: {
              ...courseFilter,
              status: { $in: ['paid', 'confirmed'] },
            },
          },
          {
            $group: {
              _id: null,
              total: { $sum: '$amount' },
            },
          },
        ])
        .toArray(),
    ]);

    return {
      success: true,
      total,
      draft,
      pending,
      paid,
      confirmed,
      revenue: revenue[0]?.total || 0,
    };
  }

  async getDashboard() {
    return this.getStats();
  }

  async confirmEnrollment(id: string, adminId: string) {
    this.validateId(id);

    return this.confirmationService.confirmById(
      id,
      adminId,
    );
  }

    /**
   * Reminder for registrations that have not paid yet
   * (draft / initiating / pending): email + SMS.
   */
  async sendReminder(id: string) {
    const participant = await this.findParticipantById(id);

    if (!['draft', 'initiating', 'pending'].includes(participant.status)) {
      throw new ConflictException(
        'Reminders can only be sent to registrations that have not paid yet',
      );
    }

    // Do not nag someone who has just paid. If PayStation cannot be
    // reached the reminder is still allowed.
    try {
      const latest = await this.paymentService.checkPaymentForAdmin(
        participant._id,
      );

      if (latest !== participant.status) {
        throw new ConflictException(
          'This registration has just changed. Please refresh the list.',
        );
      }
    } catch (error) {
      if (error instanceof ConflictException) throw error;
    }

    const result = await this.notificationService.sendPaymentReminder(
      participant as any,
    );

    const message =
      result.email === 'sent' && result.sms === 'sent'
        ? 'Reminder sent by email and SMS'
        : result.email === 'sent'
          ? 'Reminder sent by email (SMS failed)'
          : 'Reminder sent by SMS (email failed)';

    return { success: true, message, ...result };
  }

  /**
   * Permanently delete a registration. A copy is kept in
   * batch_01_registrations_deleted for audit.
   */
  async deleteParticipant(id: string, adminId: string) {
    const participant = await this.findParticipantById(id);

    // An unpaid attempt may still have been paid at PayStation: check first.
    // This throws if PayStation cannot be reached, so we never delete on a guess.
    if (
      participant.status === 'pending' ||
      participant.status === 'initiating'
    ) {
      const latest = await this.paymentService.checkPaymentForAdmin(
        participant._id,
      );

      if (latest !== participant.status) {
        throw new ConflictException(
          'A payment was just verified for this registration. Please refresh the list.',
        );
      }
    }

    const archive = this.databaseService
      .getDb()
      .collection('batch_01_registrations_deleted');

    const { _id, ...rest } = participant;
    const deletedAt = new Date();

    await archive.insertOne({
      ...rest,
      originalId: _id,
      deletedAt,
      deletedBy: adminId || null,
      deletedStatus: participant.status,
    });

    const result = await this.registrations.deleteOne({
      _id,
      courseId: BATCH_01_COURSE_ID,
      status: participant.status,
    });

    if (result.deletedCount !== 1) {
      await archive.deleteOne({ originalId: _id, deletedAt });

      throw new ConflictException(
        'The registration changed while deleting. Please refresh and try again.',
      );
    }

    return {
      success: true,
      message: `Registration ${participant.registrationId} deleted`,
    };
  }

  async resendPaymentEmail(id: string) {
    const participant = await this.findParticipantById(id);

    if (!participant.email) {
      throw new ConflictException(
        'Participant email address is missing',
      );
    }

    if (
      participant.status !== 'paid' &&
      participant.status !== 'confirmed'
    ) {
      throw new ConflictException(
        'Payment receipt is available only for paid participants',
      );
    }

    await this.notificationService.sendPaymentReceipt(
      participant as any,
      true,
    );

    return {
      success: true,
      message: 'Payment receipt email sent successfully',
    };
  }

  /**
   * The existing Batch01NotificationService sends the
   * enrollment confirmation email with PDF attachment.
   * It does not have a separate payment-only email method.
   */
  async resendEnrollmentEmail(id: string) {
    const participant = await this.findParticipantById(id);

    if (participant.status !== 'confirmed') {
      throw new ConflictException(
        'Enrollment email is available only for confirmed participants',
      );
    }

    return this.notificationService.resendById(
      participant.registrationId,
      'email',
    );
  }

  async resendSms(id: string) {
    const participant = await this.findParticipantById(id);

    if (participant.status !== 'confirmed') {
      throw new ConflictException(
        'SMS is available only for confirmed participants',
      );
    }

    return this.notificationService.resendById(
      participant.registrationId,
      'sms',
    );
  }
}
