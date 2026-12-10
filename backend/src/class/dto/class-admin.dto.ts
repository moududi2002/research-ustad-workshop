// backend/src/class/dto/class-admin.dto.ts

import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

const PROFILE_URL = { protocols: ['http', 'https'], require_protocol: true };

export class CreateClassUserDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9+\-\s]{6,20}$/, { message: 'Enter a valid phone number' })
  phone?: string;

  @IsIn(['admin', 'teacher'])
  role!: 'admin' | 'teacher';

  // Missing = the role's default permissions.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  permissions?: string[];

  // Public profile page (clickable for students). Optional.
  @IsOptional()
  @ValidateIf((_, value) => value !== '')
  @IsUrl(PROFILE_URL, { message: 'Enter a full link starting with https://' })
  @MaxLength(500)
  profileUrl?: string;
}

// Admin / Teacher from a member of the Research Ustad team page.
export class CreateFromTeamMemberDto {
  @IsString()
  @Matches(/^[a-fA-F0-9]{24}$/, { message: 'Choose a team member' })
  memberId!: string;

  @IsIn(['admin', 'teacher'])
  role!: 'admin' | 'teacher';

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  permissions?: string[];

  // Default: the member's page on researchustad.org.
  @IsOptional()
  @ValidateIf((_, value) => value !== '')
  @IsUrl(PROFILE_URL, { message: 'Enter a full link starting with https://' })
  @MaxLength(500)
  profileUrl?: string;
}

export class UpdateClassUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9+\-\s]{6,20}$/, { message: 'Enter a valid phone number' })
  phone?: string;

  @IsOptional()
  @IsIn(['admin', 'teacher'])
  role?: 'admin' | 'teacher';

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  permissions?: string[];

  @IsOptional()
  @IsIn(['active', 'disabled'])
  status?: 'active' | 'disabled';

  // Empty text removes the link.
  @IsOptional()
  @ValidateIf((_, value) => value !== '')
  @IsUrl(PROFILE_URL, { message: 'Enter a full link starting with https://' })
  @MaxLength(500)
  profileUrl?: string;
}