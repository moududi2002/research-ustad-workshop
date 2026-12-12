// backend/src/fc-batch01/activities/schemas/activity.schemas.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type ActivityStatus = 'idle' | 'live' | 'ended';

/* ------------------------------------------------------------------ */
/* Session — where the room is                                         */
/* ------------------------------------------------------------------ */

@Schema({ timestamps: true, collection: 'fc_batch01_activity_sessions' })
export class ActivitySession {
  @Prop({ required: true, unique: true, index: true })
  slug!: string;

  @Prop({ required: true, enum: ['idle', 'live', 'ended'], default: 'idle' })
  status!: ActivityStatus;

  /** FINER: question on screen. Other kinds stay at 0. */
  @Prop({ required: true, default: -1 })
  currentIndex!: number;

  @Prop({ required: true, default: 60 })
  durationSec!: number;

  @Prop({ type: Date, default: null })
  windowStartedAt!: Date | null;

  @Prop({ type: Date, default: null })
  windowEndsAt!: Date | null;

  /** Item ids whose correct answer has been revealed to everyone. */
  @Prop({ type: [String], default: [] })
  revealed!: string[];
}
export type ActivitySessionDocument = HydratedDocument<ActivitySession>;
export const ActivitySessionSchema = SchemaFactory.createForClass(ActivitySession);

/* ------------------------------------------------------------------ */
/* Participant — a phone/browser that opened the student page          */
/* ------------------------------------------------------------------ */

@Schema({ timestamps: true, collection: 'fc_batch01_activity_participants' })
export class ActivityParticipant {
  @Prop({ required: true, index: true })
  sessionSlug!: string;

  @Prop({ required: true })
  clientToken!: string;
}
export type ActivityParticipantDocument = HydratedDocument<ActivityParticipant>;
export const ActivityParticipantSchema = SchemaFactory.createForClass(ActivityParticipant);
ActivityParticipantSchema.index(
  { sessionSlug: 1, clientToken: 1 },
  { unique: true, name: 'uniq_session_participant' },
);

/* ------------------------------------------------------------------ */
/* Response                                                            */
/* ------------------------------------------------------------------ */

@Schema({ timestamps: true, collection: 'fc_batch01_activity_responses' })
export class ActivityResponse {
  @Prop({ required: true, index: true })
  sessionSlug!: string;

  /** quiz: '_all' · finer: question id · goal-card: '_card' */
  @Prop({ required: true })
  itemId!: string;

  @Prop({ required: true })
  clientToken!: string;

  /** SHA256(IP + UA + salt) — audits only, no PII */
  @Prop({ required: true })
  deviceHash!: string;

  /** validated per activity kind in the service */
  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  payload!: Record<string, string>;

  @Prop({ default: false })
  hidden!: boolean;
}
export type ActivityResponseDocument = HydratedDocument<ActivityResponse>;
export const ActivityResponseSchema = SchemaFactory.createForClass(ActivityResponse);
ActivityResponseSchema.index(
  { sessionSlug: 1, itemId: 1, clientToken: 1 },
  { unique: true, name: 'uniq_session_item_client' },
);
