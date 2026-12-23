
// backend/src/course/usa-undergrad/dto/usa-undergrad-coupon.dto.ts

import {
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UsaUndergradCreateCouponDto {
  @IsString()
  @MaxLength(32)
  code: string;

  @IsIn([
    'final_price',
    'percentage',
    'fixed',
  ])
  type: 'final_price' | 'percentage' | 'fixed';

  @IsInt()
  @Min(1)
  @Max(999)
  value: number;

  @IsOptional()
  @IsEmail()
  allowedEmail?: string;

  @IsOptional()
  @IsString()
  expiresAt?: string;
}

export class UsaUndergradApplyCouponDto {
  @IsString()
  @MaxLength(32)
  code: string;
}
