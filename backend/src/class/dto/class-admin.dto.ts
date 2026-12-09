// backend/src/class/dto/class-admin.dto.ts

import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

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
}