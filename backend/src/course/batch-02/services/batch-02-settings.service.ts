
// backend/src/course/batch-02/services/batch-02-settings.service.ts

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
  BATCH_02_COURSE_ID,
  BATCH_02_DEFAULTS,
} from '../config/batch-02.defaults';

import {
  Batch02Settings,
} from '../types/batch-02-settings.interface';

import {
  Batch02DatabaseService,
} from '../database/batch-02-database.service';

@Injectable()
export class Batch02SettingsService
  implements OnModuleInit
{

    private settingsCollection!: Collection<Batch02Settings>;


    constructor(
    private readonly databaseService: Batch02DatabaseService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.databaseService.ready(); 
    const database = this.databaseService.getDb();

  this.settingsCollection =
    database.collection<Batch02Settings>(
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
      courseId: BATCH_02_COURSE_ID,
    },
    {
      $setOnInsert: BATCH_02_DEFAULTS,
    },
    {
      upsert: true,
    },
  );

  console.log(
    '[Batch-02] Course settings initialized',
  );
    }

  // Get the stored settings document.
  async getSettings(): Promise<Batch02Settings> {
    const settings =
      await this.settingsCollection.findOne({
        courseId: BATCH_02_COURSE_ID,
      });

    if (!settings) {
      throw new NotFoundException(
        'Batch-02 settings not found',
      );
    }

    return settings;
  }

  // Calculate the current course price.
  getCurrentPrice(
    settings: Batch02Settings,
    now: Date = new Date(),
  ): {
    basePrice: number;
    originalPrice: number;
    pricingType: 'early_bird' | 'regular';
  } {
    const isEarlyBird =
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
    settings: Batch02Settings,
    now: Date = new Date(),
  ) {
    const expired =
      now.getTime() >
      new Date(settings.registrationClosesAt).getTime();

    const manuallyDisabled =
      settings.registrationEnabled === false;

    // Registration has an opening time from Batch-02 onwards.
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

    const updates: Partial<Batch02Settings> = {};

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

      // The course start date is also the registration closing date.
      // Both values are updated together by default.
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

    if (
      nextOpening &&
      new Date(nextOpening).getTime() >
        new Date(nextClosing).getTime()
    ) {
      throw new BadRequestException(
        'Registration cannot open after it closes',
      );
    }

    if (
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
        courseId: BATCH_02_COURSE_ID,
      },
      {
        $set: updates,
      },
    );

    return this.getPublicSettings();
  }
}
