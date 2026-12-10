// backend/src/class/services/class-chat.service.ts
//
// Private messages between two people.
//
// Who may write to whom (checked when a conversation starts and again on every
// message, so a student who leaves a batch can no longer write to its teacher):
//   - a student  -> the teachers of their batches, and the admins
//   - a teacher  -> the students of the batches they teach, and other staff
//   - an admin   -> any student, and other staff
//   - never student <-> student.
// Nobody else can read a thread: every call checks that the person is in it.

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Binary, ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassChatMessage, ClassChatThread } from '../types/class-chat.types';
import { ClassSessionUser, ClassUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import {
  CHAT_MAX_LENGTH,
  CHAT_PAGE,
  chatPreview,
  cleanChatBody,
  pairKey,
  pairOf,
} from '../utils/class-chat-helpers';
import { escapeRegex } from '../utils/class-helpers';
import { CHAT_IMAGE_MAX_BYTES, avatarOf, detectAvatar } from '../utils/class-profile-helpers';
import { throttle } from '../utils/rate-limit';
import { ClassBatchAccessService } from './class-batch-access.service';
import { ClassRealtimeService } from './class-realtime.service';

const STAFF = ['teacher', 'admin', 'super_admin'];

type Person = Pick<
  ClassUser,
  '_id' | 'fullName' | 'role' | 'studentId' | 'status' | 'nickname' | 'photoUrl' | 'avatarV'
>;

const PERSON_FIELDS = {
  fullName: 1,
  role: 1,
  studentId: 1,
  status: 1,
  nickname: 1,
  photoUrl: 1,
  avatarV: 1,
};

const toPerson = (user: Person) => ({
  userId: user._id.toHexString(),
  fullName: user.fullName,
  role: user.role,
  studentId: user.studentId ?? null,
  nickname: user.nickname ?? null,
  avatar: avatarOf(user),
});

@Injectable()
export class ClassChatService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly access: ClassBatchAccessService,
    // Live events (missing in scripts and tests: then nothing is sent).
    @Optional() private readonly realtime?: ClassRealtimeService,
  ) {}

  // Sends the same event to both people of a conversation; `shape` makes the
  // payload for each (for example "mine" differs).
  private tell(thread: ClassChatThread, event: string, shape: (userId: string) => Record<string, unknown>) {
    if (!this.realtime) return;

    for (const id of thread.participants) {
      const userId = id.toHexString();

      this.realtime.toUser(userId, event, shape(userId));
    }
  }

  /* --------------------------------------------------------------- rules */

  // Batches (ids) where this student is enrolled in a published course.
  private async studentBatchIds(userId: ObjectId): Promise<ObjectId[]> {
    const enrollments = await this.db
      .enrollments()
      .find({ userId, status: { $in: ['active', 'completed'] } })
      .toArray();

    if (enrollments.length === 0) return [];

    const courses = await this.db
      .courses()
      .find({ _id: { $in: enrollments.map((e) => e.courseId) }, status: 'published' })
      .toArray();

    const open = new Set(courses.map((c) => c._id.toHexString()));

    return enrollments
      .filter((e) => open.has(e.courseId.toHexString()))
      .map((e) => e.batchId);
  }

  // Teachers of the given batches (batch teachers and class teachers).
  private async teacherIdsOf(batchIds: ObjectId[]): Promise<ObjectId[]> {
    if (batchIds.length === 0) return [];

    const batches = await this.db.batches().find({ _id: { $in: batchIds } }).toArray();
    const classes = await this.db.sessions().find({ batchId: { $in: batchIds } }).toArray();

    const seen = new Map<string, ObjectId>();

    for (const id of [
      ...batches.flatMap((b) => b.teacherIds ?? []),
      ...classes.flatMap((s) => s.teacherIds ?? []),
    ]) {
      seen.set(id.toHexString(), id);
    }

    return [...seen.values()];
  }

  // Batches (ids) a teacher teaches; an admin manages all.
  private async teacherBatchIds(user: ClassSessionUser): Promise<ObjectId[]> {
    const options = await this.access.batchOptions(user);

    return options.rows.map((row) => new ObjectId(row.id));
  }

  private async loadPerson(id: ObjectId): Promise<Person | null> {
    const user = await this.db
      .users()
      .findOne({ _id: id, status: 'active' }, { projection: PERSON_FIELDS });

    return (user as Person | null) ?? null;
  }

  // True when `me` may write to `other` (an active user).
  async canWrite(me: ClassSessionUser, other: Person): Promise<boolean> {
    if (other._id.toHexString() === me.id) return false;
    if (other.status !== 'active') return false;

    const otherIsStaff = STAFF.includes(other.role);

    if (me.role === 'student') {
      if (!otherIsStaff) return false;
      if (other.role !== 'teacher') return true; // admins

      const mine = await this.studentBatchIds(new ObjectId(me.id));

      return (await this.teacherIdsOf(mine)).some((id) => id.equals(other._id));
    }

    if (other.role === 'student') {
      if (me.role === 'admin' || me.role === 'super_admin') return true;

      const batches = await this.teacherBatchIds(me);

      if (batches.length === 0) return false;

      return (
        (await this.db.enrollments().countDocuments({
          userId: other._id,
          batchId: { $in: batches },
          status: { $in: ['active', 'completed'] },
        })) > 0
      );
    }

    return otherIsStaff;
  }

  /* ------------------------------------------------------------ contacts */

  // People the user may start a conversation with.
  async contacts(me: ClassSessionUser, queryInput?: string) {
    const q = String(queryInput ?? '').trim().slice(0, 60);
    const nameFilter = q ? { fullName: new RegExp(escapeRegex(q), 'i') } : {};
    const meId = new ObjectId(me.id);
    const users = this.db.users();
    const limit = 40;

    const find = (filter: Record<string, any>) =>
      users
        .find({ status: 'active', _id: { $ne: meId }, ...nameFilter, ...filter }, { projection: PERSON_FIELDS })
        .sort({ fullName: 1 })
        .limit(limit)
        .toArray() as Promise<Person[]>;

    let rows: Person[] = [];

    if (me.role === 'student') {
      const teachers = await this.teacherIdsOf(await this.studentBatchIds(meId));

      rows = [
        ...(teachers.length ? await find({ _id: { $in: teachers, $ne: meId } }) : []),
        ...(await find({ role: { $in: ['admin', 'super_admin'] } })),
      ];
    } else {
      const staff = await find({ role: { $in: STAFF } });
      let students: Person[] = [];

      if (me.role === 'teacher') {
        const batches = await this.teacherBatchIds(me);
        const enrolled = batches.length
          ? await this.db
              .enrollments()
              .find({ batchId: { $in: batches }, status: { $in: ['active', 'completed'] } })
              .toArray()
          : [];
        const ids = [...new Map(enrolled.map((e) => [e.userId.toHexString(), e.userId])).values()];

        students = ids.length ? await find({ _id: { $in: ids } }) : [];
      } else if (q.length >= 2) {
        // Admins can write to any student, so they search by name.
        students = await find({ role: 'student' });
      }

      rows = [...staff, ...students];
    }

    const seen = new Set<string>();

    return {
      rows: rows
        .filter((row) => !seen.has(row._id.toHexString()) && seen.add(row._id.toHexString()))
        .map(toPerson)
        .slice(0, limit),
      needsSearch: me.role === 'admin' || me.role === 'super_admin',
    };
  }

  /* ------------------------------------------------------------- threads */

  private fieldOf(thread: ClassChatThread, userId: string): 'readAt0' | 'readAt1' {
    return thread.participants[0].toHexString() === userId ? 'readAt0' : 'readAt1';
  }

  private isUnread(thread: ClassChatThread, userId: string): boolean {
    if (!thread.lastSenderId || thread.lastSenderId.toHexString() === userId) return false;

    const read = thread[this.fieldOf(thread, userId)];

    return !read || read < thread.lastMessageAt;
  }

  // A thread this person is in, or "not found" (also for other people's threads).
  private async mine(me: ClassSessionUser, id: string): Promise<ClassChatThread> {
    const thread = await this.db.chatThreads().findOne({
      _id: toObjectId(id, 'Conversation'),
      participants: new ObjectId(me.id),
    });

    if (!thread) throw new NotFoundException('Conversation not found.');

    return thread;
  }

  async threads(me: ClassSessionUser) {
    const rows = await this.db
      .chatThreads()
      .find({ participants: new ObjectId(me.id), messageCount: { $gt: 0 } })
      .sort({ lastMessageAt: -1 })
      .limit(100)
      .toArray();

    const otherIds = rows.map((t) => t.participants.find((p) => p.toHexString() !== me.id)!);
    const people = otherIds.length
      ? await this.db.users().find({ _id: { $in: otherIds } }, { projection: PERSON_FIELDS }).toArray()
      : [];

    const byId = new Map(people.map((p) => [p._id.toHexString(), p as Person]));

    return {
      rows: rows.map((thread) => {
        const other = byId.get(
          thread.participants.find((p) => p.toHexString() !== me.id)!.toHexString(),
        );

        return {
          id: thread._id.toHexString(),
          other: other
            ? { ...toPerson(other), active: other.status === 'active' }
            : { userId: '', fullName: 'Removed account', role: 'student', studentId: null, nickname: null, avatar: null, active: false },
          lastPreview: thread.lastPreview,
          lastMessageAt: thread.lastMessageAt,
          lastFromMe: thread.lastSenderId?.toHexString() === me.id,
          unread: this.isUnread(thread, me.id),
        };
      }),
    };
  }

  async unreadCount(me: ClassSessionUser) {
    const rows = await this.db
      .chatThreads()
      .find({ participants: new ObjectId(me.id), messageCount: { $gt: 0 } })
      .limit(500)
      .toArray();

    return { unread: rows.filter((t) => this.isUnread(t, me.id)).length };
  }

  /* ------------------------------------------------------------ messages */

  private body(input: unknown): string {
    const body = cleanChatBody(input);

    if (!body) throw new BadRequestException('Write a message first.');

    if (body.length > CHAT_MAX_LENGTH) {
      throw new BadRequestException(`A message can have at most ${CHAT_MAX_LENGTH} characters.`);
    }

    return body;
  }

  private shape(row: ClassChatMessage, meId: string) {
    return {
      id: row._id.toHexString(),
      seq: row.seq,
      mine: row.senderId.toHexString() === meId,
      body: row.deletedAt ? '' : row.body,
      deleted: Boolean(row.deletedAt),
      image:
        row.image && !row.deletedAt
          ? { id: row.image.id.toHexString(), mime: row.image.mime, size: row.image.size }
          : null,
      createdAt: row.createdAt,
    };
  }

  // Page of a conversation, oldest first. Without `before` it is the latest
  // page, and opening it marks the thread as read.
  async messages(me: ClassSessionUser, id: string, beforeInput?: string | number) {
    const thread = await this.mine(me, id);
    const before = Number(beforeInput);

    const filter: Record<string, any> = { threadId: thread._id };

    if (Number.isFinite(before) && before > 0) filter.seq = { $lt: before };

    const rows = await this.db
      .chatMessages()
      .find(filter)
      .sort({ seq: -1 })
      .limit(CHAT_PAGE + 1)
      .toArray();

    const hasMore = rows.length > CHAT_PAGE;
    const page = rows.slice(0, CHAT_PAGE).reverse();

    if (!filter.seq) {
      await this.db
        .chatThreads()
        .updateOne({ _id: thread._id }, { $set: { [this.fieldOf(thread, me.id)]: new Date() } });

      this.realtime?.toUser(me.id, 'thread:read', { threadId: thread._id.toHexString() });
    }

    const otherId = thread.participants.find((p) => p.toHexString() !== me.id)!;
    const other = await this.loadPerson(otherId);
    const stored = other ?? (await this.db.users().findOne({ _id: otherId }, { projection: PERSON_FIELDS }));

    return {
      thread: {
        id: thread._id.toHexString(),
        other: stored
          ? { ...toPerson(stored as Person), active: (stored as Person).status === 'active' }
          : { userId: '', fullName: 'Removed account', role: 'student', studentId: null, nickname: null, avatar: null, active: false },
        // False when the rules no longer allow writing (for example the student left the batch).
        canReply: Boolean(other) && (await this.canWrite(me, other!)),
      },
      hasMore,
      rows: page.map((row) => this.shape(row, me.id)),
    };
  }

  async markRead(me: ClassSessionUser, id: string) {
    const thread = await this.mine(me, id);

    await this.db
      .chatThreads()
      .updateOne({ _id: thread._id }, { $set: { [this.fieldOf(thread, me.id)]: new Date() } });

    // The person's other devices update their unread badge.
    this.realtime?.toUser(me.id, 'thread:read', { threadId: thread._id.toHexString() });

    return { success: true };
  }

  private async post(
    me: ClassSessionUser,
    thread: ClassChatThread,
    body: string,
    image?: ClassChatMessage['image'],
  ) {
    // Fast typists are fine; scripts are not.
    throttle(`chat:send:${me.id}`, 30, 60 * 1000);

    const now = new Date();
    const meId = new ObjectId(me.id);

    // The counter is atomic: two messages at once get two different numbers.
    const updated = await this.db.chatThreads().findOneAndUpdate(
      { _id: thread._id },
      {
        $inc: { messageCount: 1 },
        $set: {
          lastMessageAt: now,
          lastSenderId: meId,
          lastPreview: body ? chatPreview(body) : '📷 Photo',
          [this.fieldOf(thread, me.id)]: now,
        },
      },
      { returnDocument: 'after' },
    );

    const seq = (updated as ClassChatThread).messageCount;

    const message = {
      threadId: thread._id,
      seq,
      senderId: meId,
      body,
      createdAt: now,
      ...(image ? { image } : {}),
    } as ClassChatMessage;

    const { insertedId } = await this.db.chatMessages().insertOne(message as any);
    const saved = { ...message, _id: insertedId } as ClassChatMessage;

    // Instant delivery: the other person (and the sender's other devices).
    this.tell(thread, 'message:new', (userId) => ({
      threadId: thread._id.toHexString(),
      message: this.shape(saved, userId),
      from: { userId: me.id, fullName: me.fullName },
    }));

    return this.shape(saved, me.id);
  }

  // First message to a person (the conversation is reused when it exists).
  async start(me: ClassSessionUser, userId: string, bodyInput: string) {
    const body = this.body(bodyInput);

    throttle(`chat:start:${me.id}`, 20, 10 * 60 * 1000);

    const otherId = toObjectId(userId, 'Person');

    if (otherId.toHexString() === me.id) {
      throw new BadRequestException('You cannot write to yourself.');
    }

    const other = await this.loadPerson(otherId);

    // The same answer for "no such person" and "not allowed": nobody can
    // use this to find out who has an account.
    if (!other || !(await this.canWrite(me, other))) {
      throw new ForbiddenException('You cannot write to this person.');
    }

    const pair = pairOf(new ObjectId(me.id), otherId);
    const key = pairKey(pair);
    const threads = this.db.chatThreads();

    let thread = await threads.findOne({ key });

    if (!thread) {
      const now = new Date();

      try {
        const { insertedId } = await threads.insertOne({
          key,
          participants: pair,
          createdAt: now,
          messageCount: 0,
          lastMessageAt: now,
          lastSenderId: null,
          lastPreview: '',
        } as any);

        thread = await threads.findOne({ _id: insertedId });
      } catch (error: any) {
        // Both people started at the same moment.
        if (error?.code !== 11000) throw error;

        thread = await threads.findOne({ key });
      }
    }

    const message = await this.post(me, thread!, body);

    return { threadId: thread!._id.toHexString(), message };
  }

  async send(me: ClassSessionUser, id: string, bodyInput: string) {
    const body = this.body(bodyInput);
    const thread = await this.mine(me, id);
    const otherId = thread.participants.find((p) => p.toHexString() !== me.id)!;
    const other = await this.loadPerson(otherId);

    if (!other || !(await this.canWrite(me, other))) {
      throw new ForbiddenException('You can no longer write to this person.');
    }

    return { message: await this.post(me, thread, body) };
  }

  // The sender can take a message back. Others only see "message deleted".
  async remove(me: ClassSessionUser, messageId: string) {
    const message = await this.db
      .chatMessages()
      .findOne({ _id: toObjectId(messageId, 'Message'), senderId: new ObjectId(me.id) });

    if (!message) throw new NotFoundException('Message not found.');

    if (!message.deletedAt) {
      await this.db
        .chatMessages()
        .updateOne({ _id: message._id }, { $set: { deletedAt: new Date(), body: '' }, $unset: { image: '' } });

      if (message.image) await this.db.chatImages().deleteOne({ _id: message.image.id });

      // The list preview must not keep showing the text.
      await this.db
        .chatThreads()
        .updateOne({ _id: message.threadId, messageCount: message.seq }, { $set: { lastPreview: '' } });

      const thread = await this.db.chatThreads().findOne({ _id: message.threadId });

      if (thread) {
        this.tell(thread, 'message:deleted', () => ({
          threadId: thread._id.toHexString(),
          messageId: message._id.toHexString(),
          seq: message.seq,
        }));
      }
    }

    return { success: true };
  }

  /* ------------------------------------------------------------- pictures */

  // A picture (with an optional text) in an existing conversation.
  async sendImage(
    me: ClassSessionUser,
    id: string,
    file: { size: number; buffer: Buffer } | undefined,
    captionInput?: unknown,
  ) {
    throttle(`chat:image:${me.id}`, 10, 60 * 1000);

    if (!file?.buffer?.length) throw new BadRequestException('Choose a picture to send.');

    if (file.buffer.length > CHAT_IMAGE_MAX_BYTES) {
      throw new PayloadTooLargeException('The picture is too big (2 MB at most).');
    }

    const mime = detectAvatar(file.buffer);

    if (!mime) throw new BadRequestException('Only JPEG, PNG or WebP pictures can be sent.');

    const caption = cleanChatBody(captionInput);

    if (caption.length > CHAT_MAX_LENGTH) {
      throw new BadRequestException(`A message can have at most ${CHAT_MAX_LENGTH} characters.`);
    }

    const thread = await this.mine(me, id);
    const otherId = thread.participants.find((p) => p.toHexString() !== me.id)!;
    const other = await this.loadPerson(otherId);

    if (!other || !(await this.canWrite(me, other))) {
      throw new ForbiddenException('You can no longer write to this person.');
    }

    const { insertedId } = await this.db.chatImages().insertOne({
      threadId: thread._id,
      senderId: new ObjectId(me.id),
      mime,
      data: new Binary(file.buffer),
      size: file.buffer.length,
      createdAt: new Date(),
    } as any);

    return { message: await this.post(me, thread, caption, { id: insertedId, mime, size: file.buffer.length }) };
  }

  // Only the two people of the conversation can open its pictures.
  async openImage(me: ClassSessionUser, imageId: string) {
    const image = await this.db.chatImages().findOne({ _id: toObjectId(imageId, 'Picture') });

    if (!image) throw new NotFoundException('Picture not found.');

    await this.mine(me, image.threadId.toHexString());

    const raw: any = image.data;

    return { mime: image.mime, bytes: Buffer.from(raw?.buffer ?? raw) };
  }
}