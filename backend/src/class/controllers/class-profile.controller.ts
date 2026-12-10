// backend/src/class/controllers/class-profile.controller.ts
//
// "My profile" (every logged-in role).

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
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
import { UpdateProfileDto } from '../dto/class-profile.dto';
import { ClassProfileService, IncomingAvatar } from '../services/class-profile.service';
import { ClassSessionUser } from '../types/class.types';
import { AVATAR_MAX_BYTES } from '../utils/class-profile-helpers';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/profile')
@UseGuards(ClassAuthGuard)
export class ClassProfileController {
  constructor(private readonly profile: ClassProfileService) {}

  @Get()
  get(@Req() req: Request) {
    return this.profile.get(userOf(req));
  }

  @Patch()
  update(@Body() dto: UpdateProfileDto, @Req() req: Request) {
    return this.profile.setNickname(userOf(req), dto.nickname, ipOf(req));
  }

  // multipart/form-data with one field: "file".
  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: AVATAR_MAX_BYTES, files: 1, fields: 1, fieldSize: 100, parts: 3 },
    }),
  )
  upload(@UploadedFile() file: IncomingAvatar | undefined, @Req() req: Request) {
    return this.profile.uploadAvatar(userOf(req), file, ipOf(req));
  }

  @Delete('avatar')
  remove(@Req() req: Request) {
    return this.profile.removeAvatar(userOf(req), ipOf(req));
  }

  // The picture changes only with a new version number in the URL, so
  // browsers may keep it for a day.
  @Get('avatar/:userId')
  async avatar(
    @Param('userId') userId: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { mime, bytes } = await this.profile.openAvatar(userOf(req), userId);

    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Length', String(bytes.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');

    return new StreamableFile(bytes);
  }
}