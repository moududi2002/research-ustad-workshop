// backend/src/class/dto/class-profile.dto.ts

import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

// The only thing a person can change on the profile besides the picture.
// Every other field is rejected by the global ValidationPipe.
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  nickname?: string;
}
// A student's own details (all optional: only what changed is sent).
export class UpdateMyDetailsDto {
  @IsOptional() @IsString() @MaxLength(100) fullName?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(150) university?: string;
  @IsOptional() @IsString() @MaxLength(150) department?: string;
  @IsOptional() @IsString() @MaxLength(60) academicStatus?: string;
}

export class EmailChangeRequestDto {
  @IsString()
  @MaxLength(160)
  newEmail!: string;

  @IsString()
  @MaxLength(500)
  reason!: string;
}

export class EmailChangeCodeDto {
  @IsString()
  @MaxLength(10)
  code!: string;
}

export class DecideEmailRequestDto {
  @IsBoolean()
  approve!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
