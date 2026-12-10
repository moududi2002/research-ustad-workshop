// backend/src/class/dto/class-chat.dto.ts

import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { CHAT_MAX_LENGTH } from '../utils/class-chat-helpers';

export class StartChatDto {
  @IsString()
  @Matches(/^[a-f0-9]{24}$/, { message: 'Choose a person to write to.' })
  userId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(CHAT_MAX_LENGTH + 500)
  body!: string;
}

export class SendChatDto {
  @IsString()
  @MinLength(1)
  @MaxLength(CHAT_MAX_LENGTH + 500)
  body!: string;
}