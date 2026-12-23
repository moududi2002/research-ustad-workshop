// backend/src/class/classroom-live/activities/activities.controller.ts
//
//   Public : GET  /api/classroom/activities/:slug
//            POST /api/classroom/activities/:slug/join
//            POST /api/classroom/activities/:slug/respond
//   Admin  : everything else (JWT)

import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { LiveAccessGuard } from '../live-access.guard';
import { computeDeviceHash } from '../device-hash';
import { ActivitiesService } from './activities.service';
import {
  ActivityClientDto,
  ActivityGotoDto,
  ActivityPublicQueryDto,
  ActivityRespondDto,
  ActivityRevealDto,
  ActivitySettingsDto,
  ActivityTimerDto,
  StartActivityDto,
} from './dto/activity.dto';

@Controller('classroom/activities')
export class ActivitiesController {
  constructor(
    private readonly service: ActivitiesService,
  ) {}

  /* ---------------- Admin ---------------- */

  @UseGuards(LiveAccessGuard)
  @Get()
  list() {
    return { success: true, activities: this.service.listSlugs() };
  }

  @UseGuards(LiveAccessGuard)
  @Get(':slug/admin')
  async admin(@Param('slug') slug: string) {
    return { success: true, view: await this.service.adminView(slug) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/start')
  async start(@Param('slug') slug: string, @Body() dto: StartActivityDto) {
    return { success: true, view: await this.service.start(slug, dto.durationSec) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/next')
  async next(@Param('slug') slug: string) {
    return { success: true, view: await this.service.next(slug) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/goto')
  async goto(@Param('slug') slug: string, @Body() dto: ActivityGotoDto) {
    return { success: true, view: await this.service.goto(slug, dto.index) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/timer')
  async timer(@Param('slug') slug: string, @Body() dto: ActivityTimerDto) {
    return { success: true, view: await this.service.setTimer(slug, dto.durationSec) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/close')
  async close(@Param('slug') slug: string) {
    return { success: true, view: await this.service.closeWindow(slug) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/end')
  async end(@Param('slug') slug: string) {
    return { success: true, view: await this.service.end(slug) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/reset')
  async reset(@Param('slug') slug: string) {
    return { success: true, view: await this.service.reset(slug) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/reveal')
  async reveal(@Param('slug') slug: string, @Body() dto: ActivityRevealDto) {
    return { success: true, view: await this.service.reveal(slug, dto) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/settings')
  async settings(@Param('slug') slug: string, @Body() dto: ActivitySettingsDto) {
    return { success: true, view: await this.service.updateSettings(slug, dto) };
  }

  @UseGuards(LiveAccessGuard)
  @Delete(':slug/responses/:id')
  async hide(@Param('slug') slug: string, @Param('id') id: string) {
    return { success: true, view: await this.service.setHidden(slug, id, true) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/responses/:id/restore')
  async restore(@Param('slug') slug: string, @Param('id') id: string) {
    return { success: true, view: await this.service.setHidden(slug, id, false) };
  }

  /* ---------------- Public (a classroom shares one Wi-Fi IP) ---------------- */
  @Get(':slug')
  async get(@Param('slug') slug: string, @Query() q: ActivityPublicQueryDto) {
    return { success: true, view: await this.service.publicView(slug, q.clientToken) };
  }
  @Post(':slug/join')
  async join(@Param('slug') slug: string, @Body() dto: ActivityClientDto) {
    return { success: true, view: await this.service.join(slug, dto.clientToken) };
  }
  @Post(':slug/respond')
  async respond(@Param('slug') slug: string, @Body() dto: ActivityRespondDto, @Req() req: Request) {
    const view = await this.service.respond(slug, dto, computeDeviceHash(req));
    return { success: true, view };
  }
}
