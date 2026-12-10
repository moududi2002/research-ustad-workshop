// backend/src/class/dto/class-profile.dto.ts

import { IsOptional, IsString, MaxLength } from 'class-validator';

// The only thing a person can change on the profile besides the picture.
// Every other field is rejected by the global ValidationPipe.
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  nickname?: string;
}