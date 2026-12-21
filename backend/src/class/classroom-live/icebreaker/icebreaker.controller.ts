// backend/src/class/classroom-live/icebreaker/icebreaker.controller.ts
//
// REST API for the live ice-breaker.
//   Public : GET  /api/classroom/icebreaker/:slug
//            POST /api/classroom/icebreaker/:slug/respond
//   Admin  : everything else (JWT)

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { LiveAccessGuard } from '../live-access.guard';
import { computeDeviceHash } from '../device-hash';
import { IcebreakerService } from './icebreaker.service';
import {
  IcebreakerGotoDto,
  IcebreakerPublicQueryDto,
  IcebreakerRespondDto,
  IcebreakerTimerDto,
  StartIcebreakerDto,
} from './dto/icebreaker.dto';

@Controller('classroom/icebreaker')
export class IcebreakerController {
  constructor(
    private readonly service: IcebreakerService,
  ) {}

  /* ---------------- Admin (JWT) ---------------- */

  @UseGuards(LiveAccessGuard)
  @Get()
  list() {
    return { success: true, slugs: this.service.listSlugs() };
  }

  @UseGuards(LiveAccessGuard)
  @Get(':slug/admin')
  async admin(@Param('slug') slug: string) {
    return { success: true, view: await this.service.adminView(slug) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/start')
  async start(@Param('slug') slug: string, @Body() dto: StartIcebreakerDto) {
    return { success: true, view: await this.service.start(slug, dto.durationSec) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/next')
  async next(@Param('slug') slug: string) {
    return { success: true, view: await this.service.next(slug) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/goto')
  async goto(@Param('slug') slug: string, @Body() dto: IcebreakerGotoDto) {
    return { success: true, view: await this.service.goto(slug, dto.index) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/timer')
  async timer(@Param('slug') slug: string, @Body() dto: IcebreakerTimerDto) {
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
  @Delete(':slug/responses/:id')
  async hide(@Param('slug') slug: string, @Param('id') id: string) {
    return { success: true, view: await this.service.setHidden(slug, id, true) };
  }

  @UseGuards(LiveAccessGuard)
  @Post(':slug/responses/:id/restore')
  async restore(@Param('slug') slug: string, @Param('id') id: string) {
    return { success: true, view: await this.service.setHidden(slug, id, false) };
  }

  /* ---------------- Public ---------------- */

  /* A whole classroom usually shares one Wi-Fi IP, so the global
     per-IP limit would block students. Reads are cheap; answers get
     a generous limit and are deduplicated per browser token. */
  @Get(':slug')
  async get(@Param('slug') slug: string, @Query() q: IcebreakerPublicQueryDto) {
    return { success: true, view: await this.service.publicView(slug, q.clientToken) };
  }
  @Post(':slug/respond')
  async respond(
    @Param('slug') slug: string,
    @Body() dto: IcebreakerRespondDto,
    @Req() req: Request,
  ) {
    const view = await this.service.respond(slug, dto, computeDeviceHash(req));
    return { success: true, view };
  }
}
