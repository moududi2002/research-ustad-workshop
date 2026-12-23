// backend/src/class/classroom-live/dto/deck-settings.dto.ts

import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, Matches } from 'class-validator';

export class DeckSettingsDto {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @Matches(/^[a-z0-9-]{1,40}$/, { each: true })
  hiddenSlides?: string[];

  @IsOptional()
  @IsIn(['full', 'calm'])
  motion?: 'full' | 'calm';

  @IsOptional()
  @IsBoolean()
  slideTimer?: boolean;

  @IsOptional()
  @IsBoolean()
  studentPdf?: boolean;
}
