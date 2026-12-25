// backend/src/class/classroom-live/live-store.ts
//
// Collections of the live classroom, on the shared MongoDB connection
// (the same one the LMS uses), with the indexes the old Mongoose schemas had.

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

import { Batch01DatabaseService } from '../../course/batch-01/database/batch-01-database.service';
import { LiveModel } from './schemas/live-model';
import {
  LIVE_COLLECTIONS,
  type ActivityParticipantDoc,
  type ActivityResponseDoc,
  type ActivitySessionDoc,
  type DeckSettingsDoc,
  type GroupDoc,
  type GroupMemberDoc,
  type GroupMessageDoc,
  type GroupSessionDoc,
  type IcebreakerResponseDoc,
  type IcebreakerSessionDoc,
} from './schemas/live.types';

@Injectable()
export class LiveStore implements OnModuleInit {
  private readonly logger = new Logger(LiveStore.name);
  private indexes: Promise<void> | null = null;

  constructor(private readonly db: Batch01DatabaseService) {}

  private col(name: string) {
    return () => this.db.getDb().collection(name);
  }

  readonly icebreakerSessions = new LiveModel<IcebreakerSessionDoc>(this.col(LIVE_COLLECTIONS.icebreakerSessions));
  readonly icebreakerResponses = new LiveModel<IcebreakerResponseDoc>(this.col(LIVE_COLLECTIONS.icebreakerResponses));
  readonly activitySessions = new LiveModel<ActivitySessionDoc>(this.col(LIVE_COLLECTIONS.activitySessions));
  readonly activityParticipants = new LiveModel<ActivityParticipantDoc>(this.col(LIVE_COLLECTIONS.activityParticipants));
  readonly activityResponses = new LiveModel<ActivityResponseDoc>(this.col(LIVE_COLLECTIONS.activityResponses));

  readonly deckSettings = new LiveModel<DeckSettingsDoc>(this.col(LIVE_COLLECTIONS.deckSettings));

  readonly groupSessions = new LiveModel<GroupSessionDoc>(this.col(LIVE_COLLECTIONS.groupSessions));
  readonly groups = new LiveModel<GroupDoc>(this.col(LIVE_COLLECTIONS.groups));
  readonly groupMembers = new LiveModel<GroupMemberDoc>(this.col(LIVE_COLLECTIONS.groupMembers));
  readonly groupMessages = new LiveModel<GroupMessageDoc>(this.col(LIVE_COLLECTIONS.groupMessages));

  onModuleInit() {
    return this.ready();
  }

  /** Database connected and indexes in place. */
  ready(): Promise<void> {
    this.indexes ??= this.createIndexes();
    return this.indexes;
  }

  private async createIndexes() {
    await this.db.ready();
    const db = this.db.getDb();
    try {
      await Promise.all([
        db.collection(LIVE_COLLECTIONS.icebreakerSessions).createIndex({ slug: 1 }, { unique: true }),
        db
          .collection(LIVE_COLLECTIONS.icebreakerResponses)
          .createIndex({ sessionSlug: 1, questionId: 1, clientToken: 1 }, { unique: true, name: 'uniq_session_question_client' }),
        db.collection(LIVE_COLLECTIONS.deckSettings).createIndex({ courseKey: 1 }, { unique: true }),
        db.collection(LIVE_COLLECTIONS.groupSessions).createIndex({ slug: 1 }, { unique: true }),
        db.collection(LIVE_COLLECTIONS.groups).createIndex({ sessionSlug: 1, number: 1 }, { unique: true }),
        db.collection(LIVE_COLLECTIONS.groupMembers).createIndex({ sessionSlug: 1, userId: 1 }, { unique: true, name: 'uniq_session_user' }),
        db.collection(LIVE_COLLECTIONS.groupMembers).createIndex({ sessionSlug: 1, code: 1 }, { unique: true, name: 'uniq_session_code' }),
        // Two students can never get the same seat.
        db
          .collection(LIVE_COLLECTIONS.groupMembers)
          .createIndex({ groupId: 1, seat: 1 }, { unique: true, name: 'uniq_group_seat', partialFilterExpression: { groupId: { $type: 'string' } } }),
        db.collection(LIVE_COLLECTIONS.groupMessages).createIndex({ sessionSlug: 1, groupId: 1, createdAt: 1 }),
        db.collection(LIVE_COLLECTIONS.activitySessions).createIndex({ slug: 1 }, { unique: true }),
        db
          .collection(LIVE_COLLECTIONS.activityParticipants)
          .createIndex({ sessionSlug: 1, clientToken: 1 }, { unique: true, name: 'uniq_session_participant' }),
        db
          .collection(LIVE_COLLECTIONS.activityResponses)
          .createIndex({ sessionSlug: 1, itemId: 1, clientToken: 1 }, { unique: true, name: 'uniq_session_item_client' }),
      ]);
    } catch (error) {
      this.logger.error(`Live classroom indexes failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
