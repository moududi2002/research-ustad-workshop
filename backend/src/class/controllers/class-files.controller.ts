// backend/src/class/controllers/class-files.controller.ts
//
// Upload, download and delete of LMS files. Any logged in class user may
// call these; the service decides what each one may upload or read.

import {
  Body,
  Controller,
  Delete,
  Get,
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
import { UploadFileDto } from '../dto/class-academic.dto';
import { ClassFilesService, IncomingFile } from '../services/class-files.service';
import { ClassSessionUser } from '../types/class.types';
import { MAX_UPLOAD_BYTES, contentDisposition } from '../utils/class-file-helpers';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

@Controller('class/files')
@UseGuards(ClassAuthGuard)
export class ClassFilesController {
  constructor(private readonly files: ClassFilesService) {}

  // multipart/form-data: file + purpose (+ batchId / examId / assignmentId).
  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: MAX_UPLOAD_BYTES,
        files: 1,
        fields: 6,
        fieldSize: 200,
        parts: 8,
      },
    }),
  )
  upload(
    @Body() dto: UploadFileDto,
    @UploadedFile() file: IncomingFile | undefined,
    @Req() req: Request,
  ) {
    return this.files.upload(userOf(req), dto, file, ipOf(req));
  }

  // Images can be shown (?inline=1); everything else is always a download.
  @Get(':id')
  async download(
    @Param('id') id: string,
    @Query('inline') inline: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { file, stream } = await this.files.open(userOf(req), id);

    const showInline = inline === '1' && file.kind === 'image';

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    // Nothing in a file may run or load anything.
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');

    return new StreamableFile(stream(), {
      type: file.mime,
      length: file.size,
      disposition: contentDisposition(file.originalName, showInline),
    });
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: Request) {
    return this.files.removeUnattached(userOf(req), id);
  }
}