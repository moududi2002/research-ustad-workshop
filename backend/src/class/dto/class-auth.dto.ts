// backend/src/class/dto/class-auth.dto.ts

import {
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ClassLoginDto {
  @IsString()
  @MinLength(3)
  @MaxLength(254)
  identifier!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}

export class StudentIdDto {
  @IsString()
  @Matches(/^[A-Za-z0-9 -]{6,40}$/, {
    message: 'Enter a valid Student ID',
  })
  studentId!: string;
}

export class StudentVerifyOtpDto extends StudentIdDto {
  @IsString()
  @Matches(/^\d{6}$/, { message: 'The code must be 6 digits' })
  code!: string;
}

export class StudentRegisterDto {
  @IsString()
  @MaxLength(2000)
  verificationToken!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsString()
  @MaxLength(128)
  confirmPassword!: string;
}

/* ------------------------------------------------------- Step 2: passwords */

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  currentPassword!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;

  @IsString()
  @MaxLength(128)
  confirmPassword!: string;
}

export class ForgotPasswordRequestDto {
  @IsString()
  @MinLength(3)
  @MaxLength(254)
  identifier!: string;
}

export class ForgotPasswordResetDto extends ForgotPasswordRequestDto {
  @IsString()
  @Matches(/^\d{6}$/, { message: 'The code must be 6 digits' })
  code!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;

  @IsString()
  @MaxLength(128)
  confirmPassword!: string;
}