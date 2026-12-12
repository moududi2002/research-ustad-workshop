// backend/src/fc-batch01/icebreaker/schemas/icebreaker-session.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type IcebreakerStatus = 'idle' | 'live' | 'ended';
export type IcebreakerSessionDocument = HydratedDocument<IcebreakerSession>;

/**
 * Runtime state of one live ice-breaker. Question content comes from
 * icebreaker.definition.ts; this document only stores where the room is.
 */
@Schema({ timestamps: true, collection: 'fc_batch01_icebreaker_sessions' })
export class IcebreakerSession {
  @Prop({ required: true, unique: true, index: true })
  slug!: string;

  @Prop({ required: true, enum: ['idle', 'live', 'ended'], default: 'idle' })
  status!: IcebreakerStatus;

  /** Index of the question students currently see (-1 before start). */
  @Prop({ required: true, default: -1 })
  currentIndex!: number;

  /** Answer window per question, set by the admin. */
  @Prop({ required: true, default: 60 })
  durationSec!: number;

  @Prop({ type: Date, default: null })
  questionStartedAt!: Date | null;

  @Prop({ type: Date, default: null })
  questionEndsAt!: Date | null;
}

export const IcebreakerSessionSchema =
  SchemaFactory.createForClass(IcebreakerSession);
