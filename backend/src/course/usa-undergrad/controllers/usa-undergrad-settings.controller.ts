// backend/src/course/usa-undergrad/controllers/usa-undergrad-settings.controller.ts

import { Controller, Get } from '@nestjs/common';

import { UsaUndergradSettingsService } from '../services/usa-undergrad-settings.service';

// Settings of this workshop are edited from the LMS (Batch Management).
@Controller('course/usa-undergrad')
export class UsaUndergradSettingsController {
  constructor(
    private readonly settingsService: UsaUndergradSettingsService,
  ) {}

  // Public course settings and current pricing.
  @Get('settings')
  async getPublicSettings() {
    return this.settingsService.getPublicSettings();
  }
}
