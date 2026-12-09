// backend/src/class/controllers/class-backup.controller.ts
//
// Backups: Super Admin only (no permission can grant this to an Admin).

import { Controller, Delete, Get, Param, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassRoles } from '../auth/class-roles.decorator';
import { ClassBackupService } from '../services/class-backup.service';
import { ClassSessionUser } from '../types/class.types';
import { throttle } from '../utils/rate-limit';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/backups')
@UseGuards(ClassAuthGuard)
@ClassRoles('super_admin')
export class ClassBackupController {
  constructor(private readonly backups: ClassBackupService) {}

  @Get()
  status() {
    return this.backups.status();
  }

  @Post()
  create(@Req() req: Request) {
    throttle(`backup-create:${userOf(req).id}`, 3, 60_000);

    return this.backups.create(userOf(req), 'manual', ipOf(req));
  }

  @Post(':id/verify')
  verify(@Param('id') id: string, @Req() req: Request) {
    throttle(`backup-verify:${userOf(req).id}`, 6, 60_000);

    return this.backups.verify(userOf(req), id, ipOf(req));
  }

  @Get(':id/download')
  async download(@Param('id') id: string, @Req() req: Request, @Res() res: Response) {
    throttle(`backup-download:${userOf(req).id}`, 6, 60_000);

    const file = await this.backups.download(userOf(req), id, ipOf(req));

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.setHeader('Content-Length', file.buffer.length);
    // The file holds every account: never cached.
    res.setHeader('Cache-Control', 'no-store');

    return res.send(file.buffer);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: Request) {
    throttle(`backup-delete:${userOf(req).id}`, 10, 60_000);

    return this.backups.remove(userOf(req), id, ipOf(req));
  }
}