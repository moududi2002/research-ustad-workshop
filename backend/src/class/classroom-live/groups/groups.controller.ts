// backend/src/class/classroom-live/groups/groups.controller.ts
//
// Virtual groups of a live activity: /api/classroom/groups/:slug
//   LMS menu  : GET  (list of the activities this user may open)
//   Everyone  : GET  :slug                 (state; without login only the shared part)
//   Student   : POST :slug/{enter,join,leave,name,pen,draft,submit,reopen,chat,vote}
//   Instructor: GET  :slug/monitor[/:groupId]
//               POST :slug/{control,settings}, :slug/groups/:id, :slug/members/:id, :slug/messages/:id
//   Admin     : POST :slug/{homework,reset}

import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

import { CLASS_ALLOWED_ORIGINS } from '../../config/class.constants';
import type { ClassSessionUser } from '../../types/class.types';
import { LiveAccessService } from '../live-access.service';
import {
  GroupBlockDto,
  GroupChatDto,
  GroupControlDto,
  GroupDraftDto,
  GroupFlagsDto,
  GroupHiddenDto,
  GroupHomeworkDto,
  GroupIdDto,
  GroupNameDto,
  GroupPenDto,
  GroupSettingsDto,
} from './dto/groups.dto';
import { GroupsService } from './groups.service';

@Controller('classroom/groups')
export class GroupsController {
  constructor(
    private readonly groups: GroupsService,
    private readonly access: LiveAccessService,
  ) {}

  /* ---------------- LMS menu ---------------- */

  @Get()
  async list(@Req() req: Request) {
    const user = await this.user(req);
    return { activities: await this.groups.list(user, this.access.isAdmin(user)) };
  }

  /* ---------------- Everyone ---------------- */

  @Get(':slug')
  async get(@Param('slug') slug: string, @Req() req: Request) {
    return { view: await this.groups.studentView(slug, await this.access.userFromCookie(req.headers.cookie)) };
  }

  /* ---------------- Student ---------------- */

  @Post(':slug/enter')
  @HttpCode(200)
  async enter(@Param('slug') slug: string, @Req() req: Request) {
    return { view: await this.groups.enter(slug, await this.student(slug, req)) };
  }

  @Post(':slug/join')
  @HttpCode(200)
  async join(@Param('slug') slug: string, @Body() dto: GroupIdDto, @Req() req: Request) {
    return { view: await this.groups.join(slug, await this.student(slug, req), dto.groupId.toLowerCase()) };
  }

  @Post(':slug/leave')
  @HttpCode(200)
  async leave(@Param('slug') slug: string, @Req() req: Request) {
    return { view: await this.groups.leave(slug, await this.student(slug, req)) };
  }

  @Post(':slug/name')
  @HttpCode(200)
  async name(@Param('slug') slug: string, @Body() dto: GroupNameDto, @Req() req: Request) {
    return { view: await this.groups.setName(slug, await this.student(slug, req), dto.name) };
  }

  @Post(':slug/pen')
  @HttpCode(200)
  async pen(@Param('slug') slug: string, @Body() dto: GroupPenDto, @Req() req: Request) {
    return { view: await this.groups.pen(slug, await this.student(slug, req), dto.action) };
  }

  @Post(':slug/draft')
  @HttpCode(200)
  async draft(@Param('slug') slug: string, @Body() dto: GroupDraftDto, @Req() req: Request) {
    return this.groups.draft(slug, await this.student(slug, req), dto.values);
  }

  @Post(':slug/submit')
  @HttpCode(200)
  async submit(@Param('slug') slug: string, @Req() req: Request) {
    return { view: await this.groups.submit(slug, await this.student(slug, req)) };
  }

  @Post(':slug/reopen')
  @HttpCode(200)
  async reopen(@Param('slug') slug: string, @Req() req: Request) {
    return { view: await this.groups.reopen(slug, await this.student(slug, req)) };
  }

  @Post(':slug/chat')
  @HttpCode(200)
  async chat(@Param('slug') slug: string, @Body() dto: GroupChatDto, @Req() req: Request) {
    return { message: await this.groups.chat(slug, await this.student(slug, req), dto.text) };
  }

  @Post(':slug/vote')
  @HttpCode(200)
  async vote(@Param('slug') slug: string, @Body() dto: GroupIdDto, @Req() req: Request) {
    return { view: await this.groups.vote(slug, await this.student(slug, req), dto.groupId.toLowerCase()) };
  }

  /* ---------------- Instructor ---------------- */

  @Get(':slug/monitor')
  async monitor(@Param('slug') slug: string, @Req() req: Request) {
    await this.presenter(slug, req);
    return { view: await this.groups.monitor(slug) };
  }

  @Get(':slug/monitor/:groupId')
  async messages(@Param('slug') slug: string, @Param('groupId') groupId: string, @Req() req: Request) {
    await this.presenter(slug, req);
    return { messages: await this.groups.monitorMessages(slug, groupId) };
  }

  @Post(':slug/control')
  @HttpCode(200)
  async control(@Param('slug') slug: string, @Body() dto: GroupControlDto, @Req() req: Request) {
    await this.presenter(slug, req);
    return { view: await this.groups.control(slug, dto.action, dto.durationSec) };
  }

  @Post(':slug/settings')
  @HttpCode(200)
  async settings(@Param('slug') slug: string, @Body() dto: GroupSettingsDto, @Req() req: Request) {
    await this.presenter(slug, req);
    return { view: await this.groups.settings(slug, dto) };
  }

  @Post(':slug/groups/:id')
  @HttpCode(200)
  async flags(@Param('slug') slug: string, @Param('id') id: string, @Body() dto: GroupFlagsDto, @Req() req: Request) {
    await this.presenter(slug, req);
    return { view: await this.groups.flags(slug, id, dto) };
  }

  @Post(':slug/members/:id')
  @HttpCode(200)
  async block(@Param('slug') slug: string, @Param('id') id: string, @Body() dto: GroupBlockDto, @Req() req: Request) {
    await this.presenter(slug, req);
    return { view: await this.groups.block(slug, id, dto.blocked) };
  }

  @Post(':slug/messages/:id')
  @HttpCode(200)
  async hideMessage(@Param('slug') slug: string, @Param('id') id: string, @Body() dto: GroupHiddenDto, @Req() req: Request) {
    await this.presenter(slug, req);
    return { messages: await this.groups.hideMessage(slug, id, dto.hidden) };
  }

  @Post(':slug/homework')
  @HttpCode(200)
  async homework(@Param('slug') slug: string, @Body() dto: GroupHomeworkDto, @Req() req: Request) {
    const user = await this.presenter(slug, req);
    if (!this.access.isAdmin(user)) throw new ForbiddenException('Only an admin can open the activity or change its deadline.');
    return { view: await this.groups.homework(slug, dto.action, dto.dueAt) };
  }

  @Post(':slug/reset')
  @HttpCode(200)
  async reset(@Param('slug') slug: string, @Req() req: Request) {
    const user = await this.presenter(slug, req);
    if (!this.access.isAdmin(user)) throw new ForbiddenException('Only an admin can reset an activity.');
    return { view: await this.groups.reset(slug) };
  }

  /* ---------------- Who is it ---------------- */

  private async user(req: Request): Promise<ClassSessionUser> {
    // Changes made with the login cookie must come from our own site.
    const origin = req.headers.origin;
    if (req.method !== 'GET' && origin && !CLASS_ALLOWED_ORIGINS.includes(origin)) {
      throw new ForbiddenException('Invalid request origin.');
    }
    const user = await this.access.userFromCookie(req.headers.cookie);
    if (!user) throw new UnauthorizedException('Please log in.');
    return user;
  }

  private async student(slug: string, req: Request) {
    const user = await this.user(req);
    if (!(await this.groups.accessOf(slug, user)).take) {
      throw new ForbiddenException('This activity is for the students of this course.');
    }
    return user;
  }

  private async presenter(slug: string, req: Request) {
    const user = await this.user(req);
    if (!(await this.groups.accessOf(slug, user)).present) throw new ForbiddenException('Not allowed for this class.');
    return user;
  }
}
