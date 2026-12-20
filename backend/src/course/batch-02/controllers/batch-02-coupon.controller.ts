// backend/src/course/batch-02/controllers/batch-02-coupon.controller.ts
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  ForbiddenException,
} from '@nestjs/common';

import { Request } from 'express';

import { Batch02CouponService } from '../services/batch-02-coupon.service';

import {
  Batch02ApplyCouponDto,
} from '../dto/batch-02-coupon.dto';

const COOKIE_NAME = 'ru_batch02_access';

@Controller('course/batch-02')
export class Batch02CouponController {
  constructor(
    private readonly couponService: Batch02CouponService,
  ) {}

  private resolveToken(
    req: Request,
    headerToken?: string,
  ): string {
    if (headerToken?.trim()) {
      return headerToken.trim();
    }

    const origin = req.headers.origin;

    if (
      origin &&
      origin !== 'https://workshop.researchustad.org' &&
      origin !== 'http://localhost:3000'
    ) {
      throw new ForbiddenException('Invalid request origin');
    }

    const cookieToken = req.cookies?.[COOKIE_NAME];

    return typeof cookieToken === 'string'
      ? cookieToken
      : '';
  }

  // Participant: apply coupon
  @Post('coupon/apply')
  @HttpCode(HttpStatus.OK)
  async applyCoupon(
    @Req() req: Request,
    @Headers('x-course-access') headerToken: string,
    @Body() body: Batch02ApplyCouponDto,
  ) {
    return this.couponService.applyCoupon(
      this.resolveToken(req, headerToken),
      body.code,
    );
  }

  // Participant: remove coupon
  @Post('coupon/remove')
  @HttpCode(HttpStatus.OK)
  async removeCoupon(
    @Req() req: Request,
    @Headers('x-course-access') headerToken: string,
  ) {
    return this.couponService.removeCoupon(
      this.resolveToken(req, headerToken),
    );
  }

  // Coupons of Batch-02 are managed from the LMS (Batch Management).

}