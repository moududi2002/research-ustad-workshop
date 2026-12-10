// backend/src/class/controllers/class-chat.controller.ts
//
// Private messages (every logged-in role).

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { SendChatDto, StartChatDto } from '../dto/class-chat.dto';
import { ClassChatService } from '../services/class-chat.service';
import { ClassSessionUser } from '../types/class.types';
import { CHAT_IMAGE_MAX_BYTES } from '../utils/class-profile-helpers';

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

  // multipart/form-data: "file" (+ optional "caption").
  @Post('threads/:id/images')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: CHAT_IMAGE_MAX_BYTES, files: 1, fields: 2, fieldSize: 8000, parts: 4 },
    }),
  )
  sendImage(
    @Param('id') id: string,
    @UploadedFile() file: { size: number; buffer: Buffer } | undefined,
    @Body('caption') caption: string | undefined,
    @Req() req: Request,
  ) {
    return this.chat.sendImage(userOf(req), id, file, caption);
  }

  @Get('images/:id')
  async image(
    @Param('id') id: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { mime, bytes } = await this.chat.openImage(userOf(req), id);

    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Length', String(bytes.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');

    return new StreamableFile(bytes);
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