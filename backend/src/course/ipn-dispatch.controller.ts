// backend/src/course/ipn-dispatch.controller.ts
//
// One internal IPN address for every workshop payment:
//   PayStation -> Main Express (/api/v1/payment/ipn) -> here
// The Main Backend forwards every invoice it does not own to ONE URL
// (WORKSHOP_IPN_FORWARD_URL). This endpoint checks the HMAC once and hands
// the notification to the handler that owns the invoice: Course-01,
// Batch-01, Batch-02 or Workshop-02 (USA). Each handler still verifies the payment with
// PayStation itself; nothing here trusts the IPN body.

import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
} from '@nestjs/common';

import { CourseService } from './course.service';
import { Batch01PaymentService } from './batch-01/services/batch-01-payment.service';
import { Batch02PaymentService } from './batch-02/services/batch-02-payment.service';
import { UsaUndergradPaymentService } from './usa-undergrad/services/usa-undergrad-payment.service';
import { verifySharedIpn } from './shared-ipn-auth';

@Controller('course')
export class IpnDispatchController {
  constructor(
    private readonly course: CourseService,
    private readonly batch01: Batch01PaymentService,
    private readonly batch02: Batch02PaymentService,
    private readonly usaUndergrad: UsaUndergradPaymentService,
  ) {}

  @Post('ipn-dispatch')
  @HttpCode(HttpStatus.OK)
  async dispatch(
    @Body() body: any,
    @Headers('x-ru-ipn-timestamp') timestamp: string,
    @Headers('x-ru-ipn-signature') signature: string,
  ) {
    verifySharedIpn(body, timestamp, signature);

    // Course-01 first: its input check is the loosest, so a 400 from it
    // means the batch handlers would reject the IPN too. Each handler
    // answers 404 when the invoice is not its own; then we try the next.
    const handlers = [
      () => this.course.handleIpn(body),
      () => this.batch01.handleIpn(body),
      () => this.batch02.handleIpn(body),
      () => this.usaUndergrad.handleIpn(body),
    ];

    for (const handle of handlers) {
      try {
        return await handle();
      } catch (error) {
        // Unknown invoice for this handler: try the next one.
        if (error instanceof NotFoundException) continue;

        throw error;
      }
    }

    throw new NotFoundException('Unknown workshop invoice');
  }
}
