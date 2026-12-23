
// backend/src/course/course.module.ts

import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';

import { PaymentReceiptsModule } from '../payment-receipts/payment-receipts.module';

import { CourseController } from './course.controller';
import { IpnDispatchController } from './ipn-dispatch.controller';

import { CourseService } from './course.service';

import { CourseAdminGateway } from './course-admin.gateway';

// New independent Batch-01 module.
import { Batch01Module } from './batch-01/batch-01.module';
import { Batch02Module } from './batch-02/batch-02.module';
import { UsaUndergradModule } from './usa-undergrad/usa-undergrad.module';

@Module({
  imports: [
    AuthModule,
    PaymentReceiptsModule,

    // Research Foundation Course - Batch 01.
    Batch01Module,
    Batch02Module,
    // Workshop-02: Undergraduate Study in the USA.
    UsaUndergradModule,
  ],

  controllers: [
    CourseController,
    // Single internal IPN address for Course-01, Batch-01, Batch-02 and Workshop-02.
    IpnDispatchController,
  ],

  providers: [
    CourseService,
    CourseAdminGateway,
  ],

  exports: [
    CourseService,
  ],
})
export class CourseModule {}
