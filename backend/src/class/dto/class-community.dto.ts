// backend/src/class/dto/class-community.dto.ts
//
// Forum and notice delivery.

import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateThreadDto {
  @Transform(trim)
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(5000)
  body!: string;
}

export class UpdateThreadDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(5000)
  body?: string;
}

// Staff: pinned, locked. The author or staff: resolved.
export class ThreadStateDto {
  @IsOptional()
  @IsBoolean()
  pinned?: boolean;

  @IsOptional()
  @IsBoolean()
  locked?: boolean;

  @IsOptional()
  @IsBoolean()
  resolved?: boolean;
}

export class PostBodyDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  body!: string;
}

export class MarkSeenDto {
  // The time of the newest item the person has seen (ISO date).
  @IsOptional()
  @IsString()
  @MaxLength(40)
  upTo?: string;
}

export class SendNoticeDto {
  @IsOptional()
  @IsBoolean()
  email?: boolean;

  @IsOptional()
  @IsBoolean()
  sms?: boolean;
}