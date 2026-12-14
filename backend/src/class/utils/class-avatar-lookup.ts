// backend/src/class/utils/class-avatar-lookup.ts
//
// Pictures of many people at once: user id -> AvatarInfo (uploaded picture,
// picture from the main site, or null = show the initials).

import { ObjectId } from 'mongodb';

import type { ClassDatabaseService } from '../database/class-database.service';
import { avatarOf, type AvatarInfo } from './class-profile-helpers';

export async function avatarLookup(
  db: ClassDatabaseService,
  ids: Iterable<string | ObjectId | null | undefined>,
): Promise<Map<string, AvatarInfo>> {
  const unique = new Set<string>();

  for (const id of ids) {
    const hex = id instanceof ObjectId ? id.toHexString() : id;
    if (hex && ObjectId.isValid(hex)) unique.add(hex);
  }

  if (!unique.size) return new Map();

  const users = await db
    .users()
    .find(
      { _id: { $in: [...unique].map((id) => new ObjectId(id)) } },
      { projection: { avatarV: 1, photoUrl: 1 } },
    )
    .toArray();

  return new Map(users.map((u) => [u._id.toHexString(), avatarOf(u)]));
}
