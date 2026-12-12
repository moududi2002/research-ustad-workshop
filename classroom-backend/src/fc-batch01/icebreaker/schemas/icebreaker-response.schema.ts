// backend/src/fc-batch01/icebreaker/schemas/icebreaker-response.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type IcebreakerResponseDocument = HydratedDocument<IcebreakerResponse>;

@Schema({ timestamps: true, collection: 'fc_batch01_icebreaker_responses' })
export class IcebreakerResponse {
  @Prop({ required: true, index: true })
  sessionSlug!: string;

  @Prop({ required: true })
  questionId!: string;

  /**
   * Random id kept in the student's browser. Used for one-answer-per-
   * question instead of IP, because a whole classroom often shares
   * one Wi-Fi IP and the same phone model.
   */
  @Prop({ required: true })
  clientToken!: string;

  /** SHA256(IP + UA + salt) — kept for audits only, no PII stored. */
  @Prop({ required: true })
  deviceHash!: string;

  @Prop({ type: String, default: null })
  optionId!: string | null;

  @Prop({ type: String, default: null })
  text!: string | null;

  /** Admin can hide an inappropriate text answer from the word cloud. */
  @Prop({ default: false })
  hidden!: boolean;
}

export const IcebreakerResponseSchema =
  SchemaFactory.createForClass(IcebreakerResponse);

IcebreakerResponseSchema.index(
  { sessionSlug: 1, questionId: 1, clientToken: 1 },
  { unique: true, name: 'uniq_session_question_client' },
);
