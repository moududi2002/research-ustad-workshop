// backend/src/course/usa-undergrad/usa-undergrad.module.ts
//
// Workshop-02: Undergraduate Study in the USA (public registration + payment).
// Admin work for this workshop is done from the LMS: class/batch-management.

import { Module } from '@nestjs/common';
import { PaymentReceiptsModule } from '../../payment-receipts/payment-receipts.module';

import { Batch01Module } from '../batch-01/batch-01.module';

import { UsaUndergradDatabaseService } from './database/usa-undergrad-database.service';

import { UsaUndergradSettingsController } from './controllers/usa-undergrad-settings.controller';
import { UsaUndergradRegistrationController } from './controllers/usa-undergrad-registration.controller';
import { UsaUndergradCouponController } from './controllers/usa-undergrad-coupon.controller';
import { UsaUndergradPaymentController } from './controllers/usa-undergrad-payment.controller';

import { UsaUndergradSettingsService } from './services/usa-undergrad-settings.service';
import { UsaUndergradRegistrationService } from './services/usa-undergrad-registration.service';
import { UsaUndergradCouponService } from './services/usa-undergrad-coupon.service';
import { UsaUndergradPaymentService } from './services/usa-undergrad-payment.service';
import { UsaUndergradNotificationService } from './services/usa-undergrad-notification.service';
import { UsaUndergradConfirmationService } from './services/usa-undergrad-confirmation.service';
import { UsaUndergradAdminService } from './services/usa-undergrad-admin.service';

@Module({
  imports: [
    // Shared MongoDB connection (Batch01DatabaseService).
    Batch01Module,
    PaymentReceiptsModule,
  ],

  controllers: [
    UsaUndergradSettingsController,
    UsaUndergradRegistrationController,
    UsaUndergradCouponController,
    UsaUndergradPaymentController,
  ],

  providers: [
    UsaUndergradDatabaseService,
    UsaUndergradSettingsService,
    UsaUndergradRegistrationService,
    UsaUndergradCouponService,
    UsaUndergradPaymentService,
    UsaUndergradNotificationService,
    UsaUndergradConfirmationService,
    UsaUndergradAdminService,
  ],

  exports: [
    UsaUndergradDatabaseService,
    UsaUndergradSettingsService,
    UsaUndergradCouponService,
    UsaUndergradPaymentService,
    UsaUndergradConfirmationService,
    UsaUndergradAdminService,
  ],
})
export class UsaUndergradModule {}
