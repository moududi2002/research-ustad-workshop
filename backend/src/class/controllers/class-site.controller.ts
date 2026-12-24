// backend/src/class/controllers/class-site.controller.ts
//
// Read-only information for the main website, see ClassSiteService.

import {
  Controller,
  Get,
  Header,
  Param,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';

import { SiteAdminGuard } from '../auth/site-admin.guard';
import { ClassSiteService } from '../services/class-site.service';

@Controller('class/site')
export class ClassSiteController {
  constructor(private readonly site: ClassSiteService) {}

  // Public: fees, dates and numbers of students.
  @Get('programs')
  @Header('Cache-Control', 'public, max-age=60')
  async programs() {
    return { programs: await this.site.programs() };
  }

  // Admins of the main website only.
  @Get('teachers')
  @UseGuards(SiteAdminGuard)
  @Header('Cache-Control', 'no-store')
  async teachers() {
    return { teachers: await this.site.teachers() };
  }

  // Public, because it is shown on a public course page. Teachers only.
  @Get('teachers/:id/photo')
  async photo(
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { mime, bytes } = await this.site.photo(id);

    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Length', String(bytes.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    return new StreamableFile(bytes);
  }
}
