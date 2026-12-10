// backend/src/class/types/class-chat.types.ts

import { Binary, ObjectId } from 'mongodb';

// A private conversation between two people.
export interface ClassChatThread {
  _id: ObjectId;
  // The two user ids (hex, sorted) joined with ":" - one thread per pair.
  key: string;
  // Sorted like the key: participants[0] / participants[1].
  participants: ObjectId[];
  createdAt: Date;

  // Number of messages ever sent (also the number of the last one).
  messageCount: number;
  lastMessageAt: Date;
  lastSenderId: ObjectId | null;
  lastPreview: string;

  // When each person last read the thread. Separate fields, so two people
  // reading at the same time never overwrite each other.
  readAt0?: Date;
  readAt1?: Date;
}

export interface ClassChatMessage {
  _id: ObjectId;
  threadId: ObjectId;
  // 1, 2, 3 ... inside the thread.
  seq: number;
  senderId: ObjectId;
  body: string;
  createdAt: Date;
  deletedAt?: Date;
  // A picture sent with the message (the text is then the caption, may be empty).
  image?: { id: ObjectId; mime: 'image/jpeg' | 'image/png' | 'image/webp'; size: number };
}

// The bytes of a picture sent in a conversation. Small: the browser shrinks it first.
export interface ClassChatImage {
  _id: ObjectId;
  threadId: ObjectId;
  senderId: ObjectId;
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
  data: Binary;
  size: number;
  createdAt: Date;
}