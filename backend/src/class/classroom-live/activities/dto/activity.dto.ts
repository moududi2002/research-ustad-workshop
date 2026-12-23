// backend/src/class/classroom-live/activities/dto/activity.dto.ts

import {
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const MIN_SEC = 10;
const MAX_SEC = 1800;

export class StartActivityDto {
  @IsOptional()
  @IsInt()
  @Min(MIN_SEC)
  @Max(MAX_SEC)
  durationSec?: number;
}

export class ActivityTimerDto {
  @IsInt()
  @Min(MIN_SEC)
  @Max(MAX_SEC)
  durationSec!: number;
}

export class ActivityGotoDto {
  @IsInt()
  @Min(0)
  @Max(50)
  index!: number;
}

export class ActivityRevealDto {
  /** one item id, or omit with all=true */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  itemId?: string;

  @IsOptional()
  @IsBoolean()
  all?: boolean;

  /** false = hide again */
  @IsOptional()
  @IsBoolean()
  revealed?: boolean;
}

export class ActivitySettingsDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsIn(['live', 'after'])
  results?: 'live' | 'after';

  @IsOptional()
  @IsBoolean()
  approveFirst?: boolean;

  @IsOptional()
  @IsBoolean()
  teacherControl?: boolean;
}

export class ActivityClientDto {
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  @Matches(/^[A-Za-z0-9_-]+$/)
  clientToken!: string;
}

export class ActivityPublicQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  clientToken?: string;
}

export class ActivityRespondDto extends ActivityClientDto {
  /** quiz: '_all' · finer: current question id · goal-card: '_card' */
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  itemId!: string;

  /** shape checked per activity kind in the service */
  @IsObject()
  payload!: Record<string, unknown>;
}
