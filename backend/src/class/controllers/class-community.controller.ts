// backend/src/class/controllers/class-community.controller.ts
//
// Forum (all four roles), the notification bell (all four roles) and the
// notice email / SMS buttons (announcements.manage).

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassPermissions, ClassRoles } from '../auth/class-roles.decorator';
import {
  CreateThreadDto,
  MarkSeenDto,
  PostBodyDto,
  SendNoticeDto,
  ThreadStateDto,
  UpdateThreadDto,
} from '../dto/class-community.dto';
import { ClassForumService } from '../services/class-forum.service';
import { ClassLinkNamesService } from '../services/class-link-names.service';
import { ClassMessagesService } from '../services/class-messages.service';
import { ClassNotificationsService } from '../services/class-notifications.service';
import { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

/* ------------------------------------------------------------- forum */

@Controller('class/forum')
@UseGuards(ClassAuthGuard)
@ClassRoles('student', 'teacher', 'admin', 'super_admin')
export class ClassForumController {
  constructor(
    private readonly forum: ClassForumService,
    private readonly names: ClassLinkNamesService,
  ) {}

  @Get('batches')
  async batches(@Req() req: Request) {
    const [{ rows }, names] = await Promise.all([
      this.forum.batches(userOf(req)),
      this.names.batchNames(),
    ]);

    return { rows: rows.map((row) => ({ ...row, slug: names.get(row.id) })) };
  }

  @Get('batches/:batchId/threads')
  list(
    @Param('batchId') batchId: string,
    @Query('search') search: string | undefined,
    @Query('filter') filter: string | undefined,
    @Query('page') page: string | undefined,
    @Req() req: Request,
  ) {
    return this.forum.list(userOf(req), batchId, {
      search,
      filter,
      page: page ? Number(page) : 1,
    });
  }

  @Post('batches/:batchId/threads')
  create(
    @Param('batchId') batchId: string,
    @Body() dto: CreateThreadDto,
    @Req() req: Request,
  ) {
    return this.forum.createThread(userOf(req), batchId, dto);
  }

  @Get('threads/:id')
  get(@Param('id') id: string, @Req() req: Request) {
    return this.forum.get(userOf(req), id);
  }

  @Patch('threads/:id')
  edit(@Param('id') id: string, @Body() dto: UpdateThreadDto, @Req() req: Request) {
    return this.forum.editThread(userOf(req), id, dto);
  }

  @Patch('threads/:id/state')
  state(@Param('id') id: string, @Body() dto: ThreadStateDto, @Req() req: Request) {
    return this.forum.setState(userOf(req), id, dto, ipOf(req));
  }

  @Delete('threads/:id')
  removeThread(@Param('id') id: string, @Req() req: Request) {
    return this.forum.removeThread(userOf(req), id, ipOf(req));
  }

  @Post('threads/:id/posts')
  reply(@Param('id') id: string, @Body() dto: PostBodyDto, @Req() req: Request) {
    return this.forum.reply(userOf(req), id, dto.body);
  }

  @Patch('posts/:id')
  editPost(@Param('id') id: string, @Body() dto: PostBodyDto, @Req() req: Request) {
    return this.forum.editPost(userOf(req), id, dto.body);
  }

  @Delete('posts/:id')
  removePost(@Param('id') id: string, @Req() req: Request) {
    return this.forum.removePost(userOf(req), id, ipOf(req));
  }
}

/* ----------------------------------------------------- notifications */

@Controller('class/notifications')
@UseGuards(ClassAuthGuard)
@ClassRoles('student', 'teacher', 'admin', 'super_admin')
export class ClassNotificationsController {
  constructor(private readonly notifications: ClassNotificationsService) {}

  @Get()
  feed(@Req() req: Request) {
    return this.notifications.feed(userOf(req));
  }

  @Post('seen')
  seen(@Body() dto: MarkSeenDto, @Req() req: Request) {
    return this.notifications.markSeen(userOf(req), dto.upTo);
  }
}

/* ------------------------------------------------- notice messaging */

@Controller('class/engage/notices')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin', 'teacher')
@ClassPermissions('announcements.manage')
export class ClassNoticeMessagesController {
  constructor(private readonly messages: ClassMessagesService) {}

  @Get(':id/delivery')
  status(@Param('id') id: string, @Req() req: Request) {
    return this.messages.status(userOf(req), id);
  }

  @Post(':id/send')
  send(@Param('id') id: string, @Body() dto: SendNoticeDto, @Req() req: Request) {
    return this.messages.send(userOf(req), id, dto, ipOf(req));
  }

  @Post(':id/retry')
  retry(@Param('id') id: string, @Req() req: Request) {
    return this.messages.retry(userOf(req), id, ipOf(req));
  }
}