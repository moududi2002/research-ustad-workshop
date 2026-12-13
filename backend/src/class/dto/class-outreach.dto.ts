// backend/src/class/dto/class-outreach.dto.ts

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export const OUTREACH_MAX_RECIPIENTS = 5000;

export class OutreachCtaDto {
  @IsString()
  @MaxLength(60)
  label!: string;

  @IsString()
  @MaxLength(500)
  url!: string;
}

// A person typed by hand (or a copy of a listed person used for previews).
export class OutreachPersonDto {
  @IsOptional() @IsString() @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MaxLength(160) email?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(40) studentId?: string;
  @IsOptional() @IsString() @MaxLength(40) registrationId?: string;
  @IsOptional() @IsString() @MaxLength(160) university?: string;
  @IsOptional() @IsString() @MaxLength(120) department?: string;
  @IsOptional() @IsString() @MaxLength(160) course?: string;
  @IsOptional() @IsString() @MaxLength(80) batch?: string;
}

// The message itself (send, preview, test, template).
export class OutreachMessageDto {
  @IsIn(['email', 'sms'])
  channel!: 'email' | 'sms';

  @IsOptional() @IsString() @MaxLength(200) subject?: string;

  @IsOptional() @IsString() @MaxLength(200) preheader?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(60000)
  body!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => OutreachCtaDto)
  cta?: OutreachCtaDto | null;
}

export class OutreachRecipientsDto {
  // People from a list: "u:<account id>" or "r:<registration record id>".
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(OUTREACH_MAX_RECIPIENTS)
  @Matches(/^[ur]:[0-9a-f]{24}$/, { each: true })
  ids?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(OUTREACH_MAX_RECIPIENTS)
  @ValidateNested({ each: true })
  @Type(() => OutreachPersonDto)
  manual?: OutreachPersonDto[];

  // The course / batch / program the list was built from (fills
  // {{course}}, {{batch}} and {{registration_id}}).
  @IsOptional() @IsMongoId() courseId?: string;
  @IsOptional() @IsMongoId() batchId?: string;
  @IsOptional() @IsString() @MaxLength(40) programKey?: string;
}

export class SendOutreachDto extends OutreachMessageDto {
  @ValidateNested()
  @Type(() => OutreachRecipientsDto)
  recipients!: OutreachRecipientsDto;

  @IsOptional() @IsString() @MaxLength(200) audienceLabel?: string;

  // Later sending (optional).
  @IsOptional() @IsDateString() sendAt?: string;

  // One extra copy to the Admin (email only).
  @IsOptional() @IsBoolean() copyToMe?: boolean;
}

export class PreviewOutreachDto extends OutreachMessageDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => OutreachPersonDto)
  sample?: OutreachPersonDto;
}

export class TestOutreachDto extends PreviewOutreachDto {
  // Default: the Admin's own email (email) or phone (sms).
  @IsOptional() @IsString() @MaxLength(160) to?: string;
}

export class ResolveOutreachDto {
  @IsString()
  @MaxLength(200000)
  text!: string;
}

export class SaveOutreachTemplateDto extends OutreachMessageDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;
}
