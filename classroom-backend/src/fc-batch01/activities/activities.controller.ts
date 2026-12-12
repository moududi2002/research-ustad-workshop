// backend/src/fc-batch01/activities/activities.controller.ts
//
//   Public : GET  /api/fc-batch01/activities/:slug
//            POST /api/fc-batch01/activities/:slug/join
//            POST /api/fc-batch01/activities/:slug/respond
//   Admin  : everything else (JWT)

import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { ClassroomAccessGuard } from '../access/classroom-access.guard';
import { Public } from '@/common/decorators/public.decorator';
import { computeDeviceHash } from '@/common/utils/device-hash.util';
import { ActivitiesService } from './activities.service';
import {
  ActivityClientDto,
  ActivityGotoDto,
  ActivityPublicQueryDto,
  ActivityRespondDto,
  ActivityRevealDto,
  ActivityTimerDto,
  StartActivityDto,
} from './dto/activity.dto';

@Controller('fc-batch01/activities')
export class ActivitiesController {
  constructor(
    private readonly service: ActivitiesService,
    private readonly config: ConfigService,
  ) {}

  /* ---------------- Admin ---------------- */

  @UseGuards(ClassroomAccessGuard)
  @Get()
  list() {
    return { success: true, activities: this.service.listSlugs() };
  }

  @UseGuards(ClassroomAccessGuard)
  @Get(':slug/admin')
  async admin(@Param('slug') slug: string) {
    return { success: true, view: await this.service.adminView(slug) };
  }

  @UseGuards(ClassroomAccessGuard)
  @Post(':slug/start')
  async start(@Param('slug') slug: string, @Body() dto: StartActivityDto) {
    return { success: true, view: await this.service.start(slug, dto.durationSec) };
  }

  @UseGuards(ClassroomAccessGuard)
  @Post(':slug/next')
  async next(@Param('slug') slug: string) {
    return { success: true, view: await this.service.next(slug) };
  }

  @UseGuards(ClassroomAccessGuard)
  @Post(':slug/goto')
  async goto(@Param('slug') slug: string, @Body() dto: ActivityGotoDto) {
    return { success: true, view: await this.service.goto(slug, dto.index) };
  }

  @UseGuards(ClassroomAccessGuard)
  @Post(':slug/timer')
  async timer(@Param('slug') slug: string, @Body() dto: ActivityTimerDto) {
    return { success: true, view: await this.service.setTimer(slug, dto.durationSec) };
  }

  @UseGuards(ClassroomAccessGuard)
  @Post(':slug/close')
  async close(@Param('slug') slug: string) {
    return { success: true, view: await this.service.closeWindow(slug) };
  }

  @UseGuards(ClassroomAccessGuard)
  @Post(':slug/end')
  async end(@Param('slug') slug: string) {
    return { success: true, view: await this.service.end(slug) };
  }

  @UseGuards(ClassroomAccessGuard)
  @Post(':slug/reset')
  async reset(@Param('slug') slug: string) {
    return { success: true, view: await this.service.reset(slug) };
  }

  @UseGuards(ClassroomAccessGuard)
  @Post(':slug/reveal')
  async reveal(@Param('slug') slug: string, @Body() dto: ActivityRevealDto) {
    return { success: true, view: await this.service.reveal(slug, dto) };
  }

  @UseGuards(ClassroomAccessGuard)
  @Delete(':slug/responses/:id')
  async hide(@Param('slug') slug: string, @Param('id') id: string) {
    return { success: true, view: await this.service.setHidden(slug, id, true) };
  }

  @UseGuards(ClassroomAccessGuard)
  @Post(':slug/responses/:id/restore')
  async restore(@Param('slug') slug: string, @Param('id') id: string) {
    return { success: true, view: await this.service.setHidden(slug, id, false) };
  }

  /* ---------------- Public (a classroom shares one Wi-Fi IP) ---------------- */

  @Public()
  @SkipThrottle()
  @Get(':slug')
  async get(@Param('slug') slug: string, @Query() q: ActivityPublicQueryDto) {
    return { success: true, view: await this.service.publicView(slug, q.clientToken) };
  }

  @Public()
  @Throttle({ default: { limit: 1000, ttl: 60_000 } })
  @Post(':slug/join')
  async join(@Param('slug') slug: string, @Body() dto: ActivityClientDto) {
    return { success: true, view: await this.service.join(slug, dto.clientToken) };
  }

  @Public()
  @Throttle({ default: { limit: 1000, ttl: 60_000 } })
  @Post(':slug/respond')
  async respond(@Param('slug') slug: string, @Body() dto: ActivityRespondDto, @Req() req: Request) {
    const salt = this.config.get<string>('deviceHashSalt') ?? '';
    const view = await this.service.respond(slug, dto, computeDeviceHash(req, salt));
    return { success: true, view };
  }
}
