// backend/src/course/usa-undergrad/controllers/usa-undergrad-coupon.controller.ts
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

import { UsaUndergradCouponService } from '../services/usa-undergrad-coupon.service';

import {
  UsaUndergradApplyCouponDto,
} from '../dto/usa-undergrad-coupon.dto';

const COOKIE_NAME = 'ru_usa_undergrad_access';

@Controller('course/usa-undergrad')
export class UsaUndergradCouponController {
  constructor(
    private readonly couponService: UsaUndergradCouponService,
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
    @Body() body: UsaUndergradApplyCouponDto,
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

  // Coupons of this workshop are managed from the LMS (Batch Management).

}