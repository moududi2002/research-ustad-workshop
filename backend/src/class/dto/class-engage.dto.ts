// backend/src/class/dto/class-engage.dto.ts
//
// Attendance and notices.

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class AttendanceRecordDto {
  @IsMongoId()
  userId!: string;

  @IsIn(['present', 'late', 'absent', 'excused'])
  status!: 'present' | 'late' | 'absent' | 'excused';
}

export class SaveAttendanceDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => AttendanceRecordDto)
  records!: AttendanceRecordDto[];
}

export class CreateNoticeDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  body!: string;

  @IsOptional()
  @IsBoolean()
  pinned?: boolean;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';

  // ISO date or null.
  @IsOptional()
  @IsDateString()
  publishAt?: string | null;

  // "all" = every batch (Admin / Super Admin only).
  @IsOptional()
  @IsIn(['batch', 'all'])
  audience?: 'batch' | 'all';
}

export class UpdateNoticeDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  body?: string;

  @IsOptional()
  @IsBoolean()
  pinned?: boolean;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';

  @IsOptional()
  @IsDateString()
  publishAt?: string | null;
}