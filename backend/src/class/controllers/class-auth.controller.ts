// backend/src/class/controllers/class-auth.controller.ts

import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';

import { AllowPasswordChange } from '../auth/class-roles.decorator';
import { ClassAuthGuard } from '../auth/class-auth.guard';
import {
  CLASS_COOKIE,
  CLASS_SESSION_SECONDS,
} from '../config/class.constants';
import {
  ChangePasswordDto,
  ClassLoginDto,
  ForgotPasswordRequestDto,
  ForgotPasswordResetDto,
} from '../dto/class-auth.dto';
import { ClassAuthService } from '../services/class-auth.service';
import { throttle } from '../utils/rate-limit';
import { ClassPasswordService } from '../services/class-password.service';
import { ClassSessionUser } from '../types/class.types';

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
});

const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/auth')
export class ClassAuthController {
  constructor(
    private readonly auth: ClassAuthService,
    private readonly password: ClassPasswordService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: ClassLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    // Many tries from one address (also across many accounts) are slowed
    // down, on top of the lock of a single account.
    const ip = ipOf(req);

    throttle(`class:login:ip:${ip}`, 120, 10 * 60 * 1000);
    throttle(
      `class:login:id:${ip}:${String(dto.identifier).trim().toLowerCase().slice(0, 100)}`,
      15,
      10 * 60 * 1000,
    );

    const { token, user } = await this.auth.login(
      dto.identifier,
      dto.password,
      ipOf(req),
      String(req.headers['user-agent'] ?? ''),
    );

    res.cookie(CLASS_COOKIE, token, {
      ...cookieOptions(),
      maxAge: CLASS_SESSION_SECONDS * 1000,
    });

    return { success: true, user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    // This browser's session row goes too, so the old token is dead everywhere.
    const token = String(req.cookies?.[CLASS_COOKIE] ?? '');

    if (token) await this.auth.endSession(token);

    res.clearCookie(CLASS_COOKIE, cookieOptions());

    return { success: true };
  }

  @Get('me')
  @UseGuards(ClassAuthGuard)
  @AllowPasswordChange()
  me(@Req() req: Request) {
    return { user: (req as any).classUser as ClassSessionUser };
  }

  // Logged in (also allowed while a temporary password is pending).
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ClassAuthGuard)
  @AllowPasswordChange()
  async changePassword(
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, user } = await this.password.changePassword(
      (req as any).classUser as ClassSessionUser,
      dto.currentPassword,
      dto.newPassword,
      dto.confirmPassword,
      ipOf(req),
      String(req.headers['user-agent'] ?? ''),
    );

    res.cookie(CLASS_COOKIE, token, {
      ...cookieOptions(),
      maxAge: CLASS_SESSION_SECONDS * 1000,
    });

    return { success: true, user };
  }

  // Forgot password, step 1: email a code.
  @Post('forgot-password/request')
  @HttpCode(HttpStatus.OK)
  forgotRequest(@Body() dto: ForgotPasswordRequestDto, @Req() req: Request) {
    return this.password.requestReset(dto.identifier, ipOf(req));
  }

  // Forgot password, step 2: code + new password.
  @Post('forgot-password/reset')
  @HttpCode(HttpStatus.OK)
  forgotReset(@Body() dto: ForgotPasswordResetDto, @Req() req: Request) {
    return this.password.resetPassword(
      dto.identifier,
      dto.code,
      dto.newPassword,
      dto.confirmPassword,
      ipOf(req),
    );
  }
}