// backend/src/course/batch-02/database/batch-02-database.service.ts
//
// Batch-02 uses the same MongoDB connection as Batch-01 (no second client).
// Only its collections are different (batch_02_*).

import { Injectable } from '@nestjs/common';
import { Db, MongoClient } from 'mongodb';

import { Batch01DatabaseService } from '../../batch-01/database/batch-01-database.service';

@Injectable()
export class Batch02DatabaseService {
  constructor(private readonly shared: Batch01DatabaseService) {}

  ready(): Promise<void> {
    return this.shared.ready();
  }

  getClient(): MongoClient {
    return this.shared.getClient();
  }

  getDb(): Db {
    return this.shared.getDb();
  }
}
