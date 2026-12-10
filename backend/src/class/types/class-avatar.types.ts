// backend/src/class/types/class-avatar.types.ts

import { Binary, ObjectId } from 'mongodb';

// A profile picture a person uploaded. The picture itself is small
// (the browser shrinks it before upload), so it is kept in the database.
export interface ClassAvatar {
  _id: ObjectId;
  userId: ObjectId;
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
  data: Binary;
  size: number;
  // Version number: changes with every upload, so browsers refresh the picture.
  v: number;
  createdAt: Date;
}