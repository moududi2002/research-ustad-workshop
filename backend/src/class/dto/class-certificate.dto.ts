// backend/src/class/dto/class-certificate.dto.ts

import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class IssueCertificatesDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @IsMongoId({ each: true })
  userIds!: string[];

  // YYYY-MM-DD. Empty = the batch end date (or today if it is not over yet).
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'completionDate must look like 2026-12-31',
  })
  completionDate?: string;
}

export class RevokeCertificateDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}