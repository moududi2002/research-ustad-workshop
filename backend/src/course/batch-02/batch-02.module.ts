// backend/src/course/batch-02/batch-02.module.ts
//
// Research Foundation Course-2026, Batch-02 (public registration + payment).
// Admin work for this batch is done from the LMS: class/batch-management.

import { Module } from '@nestjs/common';
import { PaymentReceiptsModule } from '../../payment-receipts/payment-receipts.module';

import { Batch01Module } from '../batch-01/batch-01.module';

import { Batch02DatabaseService } from './database/batch-02-database.service';

import { Batch02SettingsController } from './controllers/batch-02-settings.controller';
import { Batch02RegistrationController } from './controllers/batch-02-registration.controller';
import { Batch02CouponController } from './controllers/batch-02-coupon.controller';
import { Batch02PaymentController } from './controllers/batch-02-payment.controller';

import { Batch02SettingsService } from './services/batch-02-settings.service';
import { Batch02RegistrationService } from './services/batch-02-registration.service';
import { Batch02CouponService } from './services/batch-02-coupon.service';
import { Batch02PaymentService } from './services/batch-02-payment.service';
import { Batch02NotificationService } from './services/batch-02-notification.service';
import { Batch02ConfirmationService } from './services/batch-02-confirmation.service';
import { Batch02AdminService } from './services/batch-02-admin.service';

@Module({
  imports: [
    // Shared MongoDB connection (Batch01DatabaseService).
    Batch01Module,
    PaymentReceiptsModule,
  ],

  controllers: [
    Batch02SettingsController,
    Batch02RegistrationController,
    Batch02CouponController,
    Batch02PaymentController,
  ],

  providers: [
    Batch02DatabaseService,
    Batch02SettingsService,
    Batch02RegistrationService,
    Batch02CouponService,
    Batch02PaymentService,
    Batch02NotificationService,
    Batch02ConfirmationService,
    Batch02AdminService,
  ],

  exports: [
    Batch02DatabaseService,
    Batch02SettingsService,
    Batch02CouponService,
    Batch02PaymentService,
    Batch02ConfirmationService,
    Batch02AdminService,
  ],
})
export class Batch02Module {}
