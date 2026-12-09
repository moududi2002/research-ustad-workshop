// backend/src/class/controllers/class-student-registration.controller.ts

import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { Request } from 'express';

import {
  StudentIdDto,
  StudentRegisterDto,
  StudentVerifyOtpDto,
} from '../dto/class-auth.dto';
import { ClassStudentRegistrationService } from '../services/class-student-registration.service';

@Controller('class/student')
export class ClassStudentRegistrationController {
  constructor(
    private readonly registration: ClassStudentRegistrationService,
  ) {}

  // 1) Search by Student ID -> masked email
  @Post('lookup')
  @HttpCode(HttpStatus.OK)
  lookup(@Body() dto: StudentIdDto, @Req() req: Request) {
    return this.registration.lookup(dto.studentId, req.ip || 'unknown');
  }

  // 2) Send the OTP to that email
  @Post('send-otp')
  @HttpCode(HttpStatus.OK)
  sendOtp(@Body() dto: StudentIdDto, @Req() req: Request) {
    return this.registration.sendOtp(dto.studentId, req.ip || 'unknown');
  }

  // 3) Verify the OTP -> student information
  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  verifyOtp(@Body() dto: StudentVerifyOtpDto, @Req() req: Request) {
    return this.registration.verifyOtp(
      dto.studentId,
      dto.code,
      req.ip || 'unknown',
    );
  }

  // 4) Create the account
  @Post('register')
  @HttpCode(HttpStatus.OK)
  register(@Body() dto: StudentRegisterDto, @Req() req: Request) {
    return this.registration.register(
      dto.verificationToken,
      dto.password,
      dto.confirmPassword,
      req.ip || 'unknown',
    );
  }
}