// backend/src/class/dto/class-finance.dto.ts

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const MAX_AMOUNT = 1_000_000_000;

// Fields of a record. null / '' clears an optional field when editing.
class FinanceFields {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_AMOUNT)
  amountUsd?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_AMOUNT)
  grossBdt?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  paidBy?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  method?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  reference?: string | null;

  @IsOptional()
  @IsDateString()
  nextPaymentDate?: string | null;

  @IsOptional()
  @IsDateString()
  validUntil?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsMongoId({ each: true })
  attachmentIds?: string[];
}

export class CreateFinanceEntryDto extends FinanceFields {
  @IsIn(['investment', 'earning'])
  kind!: 'investment' | 'earning';

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsDateString()
  date!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_AMOUNT)
  amountBdt!: number;
}

export class UpdateFinanceEntryDto extends FinanceFields {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_AMOUNT)
  amountBdt?: number;
}
