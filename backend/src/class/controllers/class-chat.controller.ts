// backend/src/class/controllers/class-chat.controller.ts
//
// Private messages (every logged-in role).

import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { SendChatDto, StartChatDto } from '../dto/class-chat.dto';
import { ClassChatService } from '../services/class-chat.service';
import { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;

@Controller('class/chat')
@UseGuards(ClassAuthGuard)
export class ClassChatController {
  constructor(private readonly chat: ClassChatService) {}

  @Get('contacts')
  contacts(@Req() req: Request, @Query('q') q?: string) {
    return this.chat.contacts(userOf(req), q);
  }

  @Get('unread')
  unread(@Req() req: Request) {
    return this.chat.unreadCount(userOf(req));
  }

  @Get('threads')
  threads(@Req() req: Request) {
    return this.chat.threads(userOf(req));
  }

  @Post('threads')
  @HttpCode(HttpStatus.OK)
  start(@Body() dto: StartChatDto, @Req() req: Request) {
    return this.chat.start(userOf(req), dto.userId, dto.body);
  }

  @Get('threads/:id/messages')
  messages(@Param('id') id: string, @Req() req: Request, @Query('before') before?: string) {
    return this.chat.messages(userOf(req), id, before);
  }

  @Post('threads/:id/messages')
  @HttpCode(HttpStatus.OK)
  send(@Param('id') id: string, @Body() dto: SendChatDto, @Req() req: Request) {
    return this.chat.send(userOf(req), id, dto.body);
  }

  @Post('threads/:id/read')
  @HttpCode(HttpStatus.OK)
  read(@Param('id') id: string, @Req() req: Request) {
    return this.chat.markRead(userOf(req), id);
  }

  @Delete('messages/:id')
  remove(@Param('id') id: string, @Req() req: Request) {
    return this.chat.remove(userOf(req), id);
  }
}