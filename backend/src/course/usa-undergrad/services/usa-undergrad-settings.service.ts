
// backend/src/course/usa-undergrad/services/usa-undergrad-settings.service.ts

import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';

import {
  Collection,
} from 'mongodb';

import {
  USA_UNDERGRAD_COURSE_ID,
  USA_UNDERGRAD_DEFAULTS,
} from '../config/usa-undergrad.defaults';

import {
  UsaUndergradSettings,
} from '../types/usa-undergrad-settings.interface';

import {
  UsaUndergradDatabaseService,
} from '../database/usa-undergrad-database.service';

@Injectable()
export class UsaUndergradSettingsService
  implements OnModuleInit
{

    private settingsCollection!: Collection<UsaUndergradSettings>;


    constructor(
    private readonly databaseService: UsaUndergradDatabaseService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.databaseService.ready(); 
    const database = this.databaseService.getDb();

  this.settingsCollection =
    database.collection<UsaUndergradSettings>(
      'course_settings',
    );

  await this.settingsCollection.createIndex(
    { courseId: 1 },
    { unique: true },
  );

  // Create default settings only once.
  // Existing Admin settings must never be overwritten on restart.
  await this.settingsCollection.updateOne(
    {
      courseId: USA_UNDERGRAD_COURSE_ID,
    },
    {
      $setOnInsert: USA_UNDERGRAD_DEFAULTS,
    },
    {
      upsert: true,
    },
  );

  console.log(
    '[USA Undergrad] Course settings initialized',
  );
    }

  // Get the stored settings document.
  async getSettings(): Promise<UsaUndergradSettings> {
    const settings =
      await this.settingsCollection.findOne({
        courseId: USA_UNDERGRAD_COURSE_ID,
      });

    if (!settings) {
      throw new NotFoundException(
        'Workshop settings not found',
      );
    }

    return settings;
  }

  // Calculate the current course price.
  getCurrentPrice(
    settings: UsaUndergradSettings,
    now: Date = new Date(),
  ): {
    basePrice: number;
    originalPrice: number;
    pricingType: 'early_bird' | 'regular';
  } {
    // No Early Bird deadline yet: the Early Bird fee applies.
    const isEarlyBird =
      !settings.earlyBirdEndsAt ||
      now.getTime() <=
        new Date(settings.earlyBirdEndsAt).getTime();

    if (isEarlyBird) {
      return {
        basePrice: settings.earlyBirdFee,
        originalPrice: settings.regularFee,
        pricingType: 'early_bird',
      };
    }

    return {
      basePrice: settings.regularFee,
      originalPrice: settings.regularFee,
      pricingType: 'regular',
    };
  }

  // Check whether new registrations are currently allowed.
  getRegistrationAvailability(
    settings: UsaUndergradSettings,
    now: Date = new Date(),
  ) {
    const expired =
      !!settings.registrationClosesAt &&
      now.getTime() >
        new Date(settings.registrationClosesAt).getTime();

    const manuallyDisabled =
      settings.registrationEnabled === false;

    const notStarted =
      !!settings.registrationOpensAt &&
      now.getTime() <
        new Date(settings.registrationOpensAt).getTime();

    const isOpen =
      !manuallyDisabled && !expired && !notStarted;

    let closedReason: string | null = null;

    if (manuallyDisabled) {
      closedReason = 'manually_disabled';
    } else if (expired) {
      closedReason = 'expired';
    } else if (notStarted) {
      closedReason = 'not_started';
    }

    return {
      isOpen,
      closedReason,
      registrationEnabled:
        settings.registrationEnabled,
      expired,
    };
  }

  // Public API response.
  async getPublicSettings() {
    const settings = await this.getSettings();

    const now = new Date();

    const pricing = this.getCurrentPrice(
      settings,
      now,
    );

    const availability =
      this.getRegistrationAvailability(
        settings,
        now,
      );

    return {
      courseId: settings.courseId,
      courseName: settings.courseName,
      batchName: settings.batchName,

      timezone: settings.timezone,

      pricing: {
        currency: settings.currency,
        earlyBirdFee: settings.earlyBirdFee,
        regularFee: settings.regularFee,
        currentFee: pricing.basePrice,
        originalPrice: pricing.originalPrice,
        pricingType: pricing.pricingType,
      },

      dates: {
        registrationOpensAt:
          settings.registrationOpensAt ?? null,

        earlyBirdEndsAt:
          settings.earlyBirdEndsAt,

        registrationClosesAt:
          settings.registrationClosesAt,

        courseStartAt:
          settings.courseStartAt,
      },

      registration: availability,
    };
  }

  // Admin API: update course settings.
  async updateSettings(input: {
    registrationEnabled?: boolean;
    earlyBirdFee?: number;
    regularFee?: number;
    registrationOpensAt?: string;
    earlyBirdEndsAt?: string;
    registrationClosesAt?: string;
    courseStartAt?: string;
  }) {
    const current = await this.getSettings();

    const updates: Partial<UsaUndergradSettings> = {};

    if (input.registrationEnabled !== undefined) {
      if (
        typeof input.registrationEnabled !==
        'boolean'
      ) {
        throw new BadRequestException(
          'registrationEnabled must be boolean',
        );
      }

      updates.registrationEnabled =
        input.registrationEnabled;
    }

    if (input.earlyBirdFee !== undefined) {
      const fee = Number(input.earlyBirdFee);

      if (
        !Number.isInteger(fee) ||
        fee < 1
      ) {
        throw new BadRequestException(
          'Invalid Early Bird fee',
        );
      }

      updates.earlyBirdFee = fee;
    }

    if (input.regularFee !== undefined) {
      const fee = Number(input.regularFee);

      if (
        !Number.isInteger(fee) ||
        fee < 1
      ) {
        throw new BadRequestException(
          'Invalid Regular fee',
        );
      }

      updates.regularFee = fee;
    }

    if (input.registrationOpensAt !== undefined) {
      const date = new Date(
        input.registrationOpensAt,
      );

      if (Number.isNaN(date.getTime())) {
        throw new BadRequestException(
          'Invalid registration opening date',
        );
      }

      updates.registrationOpensAt = date;
    }

    if (input.earlyBirdEndsAt !== undefined) {
      const date = new Date(
        input.earlyBirdEndsAt,
      );

      if (Number.isNaN(date.getTime())) {
        throw new BadRequestException(
          'Invalid Early Bird deadline',
        );
      }

      updates.earlyBirdEndsAt = date;
    }

    if (
      input.registrationClosesAt !== undefined
    ) {
      const date = new Date(
        input.registrationClosesAt,
      );

      if (Number.isNaN(date.getTime())) {
        throw new BadRequestException(
          'Invalid registration closing date',
        );
      }

      updates.registrationClosesAt = date;
    }

    if (input.courseStartAt !== undefined) {
      const date = new Date(
        input.courseStartAt,
      );

      if (Number.isNaN(date.getTime())) {
        throw new BadRequestException(
          'Invalid course start date',
        );
      }

      updates.courseStartAt = date;

      // The workshop date is also the closing date, unless one is given.
      if (
        input.registrationClosesAt === undefined
      ) {
        updates.registrationClosesAt = date;
      }
    }

    const nextEarlyBird =
      updates.earlyBirdEndsAt ||
      current.earlyBirdEndsAt;

    const nextClosing =
      updates.registrationClosesAt ||
      current.registrationClosesAt;

    const nextOpening =
      updates.registrationOpensAt ||
      current.registrationOpensAt;

    const nextEnabled =
      updates.registrationEnabled ??
      current.registrationEnabled;

    const nextStart =
      updates.courseStartAt || current.courseStartAt;

    // Nobody should pay for a workshop that has no date.
    if (nextEnabled && (!nextStart || !nextClosing)) {
      throw new BadRequestException(
        'Set the workshop date and the registration closing date before turning registration on',
      );
    }

    if (
      nextOpening &&
      nextClosing &&
      new Date(nextOpening).getTime() >
        new Date(nextClosing).getTime()
    ) {
      throw new BadRequestException(
        'Registration cannot open after it closes',
      );
    }

    if (
      nextEarlyBird &&
      nextClosing &&
      nextEarlyBird.getTime() >
        nextClosing.getTime()
    ) {
      throw new BadRequestException(
        'Early Bird deadline cannot be after registration closing date',
      );
    }

    const nextRegular =
      updates.regularFee ??
      current.regularFee;

    const nextEarly =
      updates.earlyBirdFee ??
      current.earlyBirdFee;

    if (nextEarly > nextRegular) {
      throw new BadRequestException(
        'Early Bird fee cannot exceed Regular fee',
      );
    }

    updates.updatedAt = new Date();

    await this.settingsCollection.updateOne(
      {
        courseId: USA_UNDERGRAD_COURSE_ID,
      },
      {
        $set: updates,
      },
    );

    return this.getPublicSettings();
  }
}
