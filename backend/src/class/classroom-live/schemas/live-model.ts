// backend/src/class/classroom-live/schemas/live-model.ts
//
// A very small Mongoose-like wrapper around a MongoDB collection, so the
// live classroom services keep the shape they had in the old
// classroom-backend (findOne → edit → save, find().sort().lean(), create).
// Adds createdAt / updatedAt like Mongoose `timestamps: true`.

import type { Collection, Document, Filter, UpdateFilter, UpdateOptions } from 'mongodb';
import { ObjectId } from 'mongodb';

export type Saved<T> = T & { _id: ObjectId; save(): Promise<void> };

// A string _id from a URL becomes an ObjectId; an invalid one matches nothing.
function normalize<T>(filter: Record<string, unknown>): Filter<T> {
  if (typeof filter._id === 'string') {
    const id = filter._id;
    return { ...filter, _id: ObjectId.isValid(id) && /^[a-f0-9]{24}$/i.test(id) ? new ObjectId(id) : new ObjectId() } as Filter<T>;
  }
  return filter as Filter<T>;
}

class LiveQuery<T> implements PromiseLike<T[]> {
  private sortSpec: Record<string, 1 | -1> | undefined;
  private projection: Record<string, 0 | 1> | undefined;

  constructor(
    private readonly col: Collection<Document>,
    private readonly filter: Filter<Document>,
    projection?: Record<string, 0 | 1>,
  ) {
    this.projection = projection;
  }

  sort(spec: Record<string, 1 | -1>) {
    this.sortSpec = spec;
    return this;
  }

  /** 'a b' → { a: 1, b: 1 } */
  select(fields: string) {
    this.projection = Object.fromEntries(fields.split(/\s+/).filter(Boolean).map((f) => [f, 1 as const]));
    return this;
  }

  lean() {
    return this;
  }

  then<R1 = T[], R2 = never>(
    onfulfilled?: ((value: T[]) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
  ): PromiseLike<R1 | R2> {
    let cursor = this.col.find(this.filter, this.projection ? { projection: this.projection } : undefined);
    if (this.sortSpec) cursor = cursor.sort(this.sortSpec);
    return (cursor.toArray() as Promise<unknown> as Promise<T[]>).then(onfulfilled, onrejected);
  }
}

export class LiveModel<T extends Document> {
  constructor(private readonly collection: () => Collection<Document>) {}

  private get col() {
    return this.collection();
  }

  async create(doc: Omit<T, '_id' | 'createdAt' | 'updatedAt'>): Promise<T & { _id: ObjectId }> {
    const now = new Date();
    const full = { ...doc, createdAt: now, updatedAt: now } as Document;
    const r = await this.col.insertOne(full);
    return { ...(full as T), _id: r.insertedId };
  }

  updateOne(filter: Record<string, unknown>, update: UpdateFilter<Document>, options?: UpdateOptions) {
    const now = new Date();
    const u = { ...update } as Record<string, any>;
    u.$set = { ...(u.$set ?? {}), updatedAt: now };
    if (options?.upsert) u.$setOnInsert = { ...(u.$setOnInsert ?? {}), createdAt: now };
    return this.col.updateOne(normalize(filter), u, options);
  }

  deleteMany(filter: Record<string, unknown>) {
    return this.col.deleteMany(normalize(filter));
  }

  find(filter: Record<string, unknown>, projection?: Record<string, 0 | 1>) {
    return new LiveQuery<T & { _id: ObjectId }>(this.col, normalize(filter), projection);
  }

  async findOne(filter: Record<string, unknown>): Promise<Saved<T> | null> {
    const doc = (await this.col.findOne(normalize(filter))) as (T & { _id: ObjectId }) | null;
    if (!doc) return null;
    const col = this.col;
    Object.defineProperty(doc, 'save', {
      enumerable: false,
      value: async () => {
        const { _id, createdAt: _c, ...rest } = doc as Record<string, unknown>;
        await col.updateOne({ _id: _id as ObjectId }, { $set: { ...rest, updatedAt: new Date() } });
      },
    });
    return doc as Saved<T>;
  }
}
