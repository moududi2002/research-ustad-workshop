// backend/src/class/types/class-community.types.ts
//
// Forum, notification state and notice email / SMS deliveries.

import { ObjectId } from 'mongodb';

import { AvatarInfo } from '../utils/class-profile-helpers';

export type ForumAuthorRole = 'student' | 'teacher' | 'admin' | 'super_admin';

// Who wrote a thread or a reply, as the API sends it. The picture is read
// from the user when the page is opened, it is never stored with the text.
export interface ForumAuthorView {
  authorId: string;
  authorName: string;
  authorRole: Exclude<ForumAuthorRole, 'super_admin'>;
  avatar: AvatarInfo;
}

// A discussion in one batch.
export interface ClassForumThread {
  _id: ObjectId;
  batchId: ObjectId;
  courseId: ObjectId;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorRole: ForumAuthorRole;
  // Staff can pin a thread to the top and lock it (no new replies).
  pinned: boolean;
  locked: boolean;
  // The author or staff can mark a question as answered.
  resolved: boolean;
  postCount: number;
  lastPostAt: Date;
  lastPostByName: string;
  createdAt: Date;
  updatedAt: Date;
  editedAt?: Date;
}

export interface ClassForumPost {
  _id: ObjectId;
  threadId: ObjectId;
  batchId: ObjectId;
  body: string;
  authorId: string;
  authorName: string;
  authorRole: ForumAuthorRole;
  createdAt: Date;
  updatedAt: Date;
  editedAt?: Date;
}

// "Everything before this time has been seen" for one user.
export interface ClassNotificationState {
  _id: ObjectId;
  userId: string;
  seenAt: Date;
  updatedAt: Date;
}

export type DeliveryChannel = 'email' | 'sms';
export type DeliveryStatus = 'queued' | 'sending' | 'sent' | 'failed';

// One notice, one student, one channel.
export interface ClassNoticeDelivery {
  _id: ObjectId;
  noticeId: ObjectId;
  // null = a notice for every batch.
  batchId: ObjectId | null;
  userId: ObjectId;
  fullName: string;
  channel: DeliveryChannel;
  // Email address or normalized phone number.
  to: string;
  status: DeliveryStatus;
  attempts: number;
  error?: string;
  startedAt?: Date;
  sentAt?: Date;
  queuedBy: string;
  createdAt: Date;
  updatedAt: Date;
}