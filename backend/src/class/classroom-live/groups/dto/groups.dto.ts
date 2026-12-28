// backend/src/class/classroom-live/groups/dto/groups.dto.ts

import { IsBoolean, IsIn, IsInt, IsISO8601, IsObject, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

const ID = /^[a-f0-9]{24}$/i;

export class GroupIdDto {
  @Matches(ID)
  groupId!: string;
}

export class GroupNameDto {
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  name!: string;
}

export class GroupPenDto {
  @IsIn(['take', 'release'])
  action!: 'take' | 'release';
}

export class GroupDraftDto {
  @IsObject()
  values!: Record<string, unknown>;
}

export class GroupChatDto {
  @IsString()
  @MinLength(1)
  @MaxLength(400)
  text!: string;
}

export const GROUP_CONTROLS = ['start', 'timer', 'merge', 'vote', 'end', 'key'] as const;
export type GroupControl = (typeof GROUP_CONTROLS)[number];

export class GroupControlDto {
  @IsIn(GROUP_CONTROLS)
  action!: GroupControl;

  @IsOptional()
  @IsInt()
  @Min(60)
  @Max(3600)
  durationSec?: number;
}

export class GroupHomeworkDto {
  /** open: start it · due: change the deadline · close: end the writing now */
  @IsIn(['open', 'due', 'close'])
  action!: 'open' | 'due' | 'close';

  @IsOptional()
  @IsISO8601({ strict: true })
  dueAt?: string;
}

export class GroupSettingsDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  groupCount?: number;
}

export class GroupFlagsDto {
  @IsOptional()
  @IsBoolean()
  hidden?: boolean;

  @IsOptional()
  @IsBoolean()
  verified?: boolean;
}

export class GroupHiddenDto {
  @IsBoolean()
  hidden!: boolean;
}

export class GroupBlockDto {
  @IsBoolean()
  blocked!: boolean;
}
