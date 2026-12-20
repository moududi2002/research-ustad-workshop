// backend/src/course/batch-02/controllers/batch-02-settings.controller.ts

import { Controller, Get } from '@nestjs/common';

import { Batch02SettingsService } from '../services/batch-02-settings.service';

// Settings of Batch-02 are edited from the LMS (Batch Management).
@Controller('course/batch-02')
export class Batch02SettingsController {
  constructor(
    private readonly settingsService: Batch02SettingsService,
  ) {}

  // Public course settings and current pricing.
  @Get('settings')
  async getPublicSettings() {
    return this.settingsService.getPublicSettings();
  }
}
