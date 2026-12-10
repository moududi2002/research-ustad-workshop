// backend/src/class/controllers/class-devices.controller.ts
//
// Devices the logged-in person is signed in on.

import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassDevicesService } from '../services/class-devices.service';
import { ClassSessionUser } from '../types/class.types';
import { throttle } from '../utils/rate-limit';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/auth/sessions')
@UseGuards(ClassAuthGuard)
export class ClassDevicesController {
  constructor(private readonly devices: ClassDevicesService) {}

  @Get()
  list(@Req() req: Request) {
    return this.devices.list(userOf(req));
  }

  // Declared before ":id" so "revoke-others" is not read as an id.
  @Post('revoke-others')
  @HttpCode(HttpStatus.OK)
  revokeOthers(@Req() req: Request) {
    throttle(`devices:${userOf(req).id}`, 20, 10 * 60 * 1000);

    return this.devices.revokeOthers(userOf(req), ipOf(req));
  }

  @Delete(':id')
  revoke(@Param('id') id: string, @Req() req: Request) {
    throttle(`devices:${userOf(req).id}`, 20, 10 * 60 * 1000);

    return this.devices.revoke(userOf(req), id, ipOf(req));
  }
}