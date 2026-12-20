// backend/src/class/dto/class-batch-management.dto.ts

import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

// Course page settings of one batch (fees, dates, registration on/off).
export class BatchSettingsDto {
  @IsOptional()
  @IsBoolean()
  registrationEnabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100000)
  earlyBirdFee?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100000)
  regularFee?: number;

  // Batch-02 onwards only (ignored for Batch-01).
  @IsOptional()
  @IsDateString()
  registrationOpensAt?: string;

  @IsOptional()
  @IsDateString()
  earlyBirdEndsAt?: string;

  @IsOptional()
  @IsDateString()
  registrationClosesAt?: string;

  @IsOptional()
  @IsDateString()
  courseStartAt?: string;
}

export class BatchCouponDto {
  @IsString()
  @MaxLength(32)
  code!: string;

  @IsIn(['final_price', 'percentage', 'fixed'])
  type!: 'final_price' | 'percentage' | 'fixed';

  @IsInt()
  @Min(1)
  @Max(999)
  value!: number;

  @IsOptional()
  @IsEmail()
  allowedEmail?: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class BatchCouponStatusDto {
  @IsBoolean()
  active!: boolean;
}
