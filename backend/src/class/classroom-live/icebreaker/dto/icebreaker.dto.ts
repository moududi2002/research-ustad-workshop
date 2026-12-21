// backend/src/class/classroom-live/icebreaker/dto/icebreaker.dto.ts

import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/** Answer window: 10 seconds … 15 minutes. */
const MIN_SEC = 10;
const MAX_SEC = 900;

export class StartIcebreakerDto {
  @IsOptional()
  @IsInt()
  @Min(MIN_SEC)
  @Max(MAX_SEC)
  durationSec?: number;
}

export class IcebreakerTimerDto {
  @IsInt()
  @Min(MIN_SEC)
  @Max(MAX_SEC)
  durationSec!: number;
}

export class IcebreakerGotoDto {
  @IsInt()
  @Min(0)
  @Max(50)
  index!: number;
}

export class IcebreakerPublicQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  clientToken?: string;
}

export class IcebreakerRespondDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  questionId!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  @Matches(/^[A-Za-z0-9_-]+$/)
  clientToken!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  optionId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  text?: string;
}
