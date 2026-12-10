// backend/src/class/dto/class-programs.dto.ts

import { IsIn, IsOptional, ValidateIf } from 'class-validator';

import { PROGRAM_KEYS } from '../config/class-programs.config';
import { CreateBatchDto } from './class-academic.dto';

// Create a batch and attach it to a program in one step.
export class CreateProgramBatchDto extends CreateBatchDto {
  @IsIn(PROGRAM_KEYS)
  programKey!: string;
}

// Link a batch to a program, or unlink it (programKey = null).
export class LinkProgramDto {
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(PROGRAM_KEYS)
  programKey!: string | null;
}