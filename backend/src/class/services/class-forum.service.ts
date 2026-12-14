// backend/src/class/services/class-forum.service.ts
//
// Batch forum. Every batch has one forum, open to the students enrolled in
// it and to the staff who manage it (Admin: all batches, Teacher: the
// batches they teach). Text only: the page shows it as plain text, so no
// HTML can be injected.

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import {
  CreateThreadDto,
  ThreadStateDto,
  UpdateThreadDto,
} from '../dto/class-community.dto';
import {
  ClassForumPost,
  ClassForumThread,
  ForumAuthorRole,
  ForumAuthorView,
} from '../types/class-community.types';
import { ClassSessionUser } from '../types/class.types';
import { toObjectId } from '../utils/class-academic-helpers';
import { escapeRegex } from '../utils/class-helpers';
import { AvatarInfo, avatarOf } from '../utils/class-profile-helpers';
import { throttle } from '../utils/rate-limit';
import { ClassAuditService } from './class-audit.service';
import { ClassBatchAccessService } from './class-batch-access.service';
import { ClassCoursesService } from './class-courses.service';

const PAGE_SIZE = 20;
const MAX_POSTS = 300;

interface ForumAccess {
  batchId: ObjectId;
  courseId: ObjectId;
  code: string;
  // Staff who manage this batch. They can pin, lock and delete.
  moderator: boolean;
}

type AvatarMap = Map<string, AvatarInfo>;

@Injectable()
export class ClassForumService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly access: ClassBatchAccessService,
    private readonly courses: ClassCoursesService,
  ) {}

  /* ------------------------------------------------------------ access */

  // Students must be enrolled (otherwise it looks like "not found").
  private async accessFor(
    user: ClassSessionUser,
    batchId: string | ObjectId,
  ): Promise<ForumAccess> {
    const id = typeof batchId === 'string' ? batchId : batchId.toHexString();

    if (user.role === 'student') {
      const batch = await this.courses.findBatch(id);

      await this.access.studentEnrollment(user, batch._id);

      return {
        batchId: batch._id,
        courseId: batch.courseId,
        code: batch.code,
        moderator: false,
      };
    }

    const batch = await this.access.manageableBatch(user, id);

    return {
      batchId: batch._id,
      courseId: batch.courseId,
      code: batch.code,
      moderator: true,
    };
  }

  private roleOf(user: ClassSessionUser): ForumAuthorRole {
    return user.role as ForumAuthorRole;
  }

  private isMine(user: ClassSessionUser, authorId: string) {
    return authorId === user.id;
  }

  private badgeOf(role: ForumAuthorRole): ForumAuthorView['authorRole'] {
    return role === 'super_admin' ? 'admin' : role;
  }

  // Pictures of all authors on the page, read together (never one by one).
  private async authorAvatars(
    viewer: ClassSessionUser,
    batchId: ObjectId,
    items: Pick<ClassForumPost, 'authorId'>[],
  ): Promise<AvatarMap> {
    const ids = [...new Set(items.map((item) => item.authorId))]
      .filter((id) => ObjectId.isValid(id))
      .map((id) => new ObjectId(id));

    if (!ids.length) return new Map();

    const users = await this.db
      .users()
      .find(
        { _id: { $in: ids } },
        { projection: { role: 1, avatarV: 1, photoUrl: 1 } },
      )
      .toArray();

    // Same rule as ClassProfileService.openAvatar: a student sees the staff
    // and the classmates, but not a student who is no longer in the batch.
    const classmates = new Set<string>();

    if (viewer.role === 'student') {
      const enrollments = await this.db
        .enrollments()
        .find(
          { batchId, userId: { $in: ids }, status: { $in: ['active', 'completed'] } },
          { projection: { userId: 1 } },
        )
        .toArray();

      for (const e of enrollments) classmates.add(e.userId.toHexString());
    }

    return new Map(
      users.map((author) => {
        const id = author._id.toHexString();

        const visible =
          viewer.role !== 'student' ||
          author.role !== 'student' ||
          id === viewer.id ||
          classmates.has(id);

        return [id, visible ? avatarOf(author) : null];
      }),
    );
  }

  /* ------------------------------------------------------------ views */

  private authorView(
    item: Pick<ClassForumPost, 'authorId' | 'authorName' | 'authorRole'>,
    avatars: AvatarMap,
  ): ForumAuthorView {
    return {
      authorId: item.authorId,
      authorName: item.authorName,
      authorRole: this.badgeOf(item.authorRole),
      avatar: avatars.get(item.authorId) ?? null,
    };
  }

  private threadView(
    thread: ClassForumThread,
    user: ClassSessionUser,
    moderator: boolean,
    avatars: AvatarMap,
  ) {
    const mine = this.isMine(user, thread.authorId);

    return {
      id: thread._id.toHexString(),
      batchId: thread.batchId.toHexString(),
      title: thread.title,
      body: thread.body,
      ...this.authorView(thread, avatars),
      mine,
      pinned: thread.pinned,
      locked: thread.locked,
      resolved: thread.resolved,
      replies: thread.postCount,
      lastPostAt: thread.lastPostAt,
      lastPostByName: thread.lastPostByName,
      createdAt: thread.createdAt,
      edited: Boolean(thread.editedAt),
      // The author edits the text. Staff cannot rewrite what a student wrote.
      canEdit: mine,
      // The author can remove an unanswered thread; staff can remove any.
      canDelete: moderator || (mine && thread.postCount === 0),
      canResolve: moderator || mine,
      canModerate: moderator,
      canReply: !thread.locked || moderator,
    };
  }

  private postView(
    post: ClassForumPost,
    user: ClassSessionUser,
    moderator: boolean,
    avatars: AvatarMap,
  ) {
    const mine = this.isMine(user, post.authorId);

    return {
      id: post._id.toHexString(),
      body: post.body,
      ...this.authorView(post, avatars),
      mine,
      createdAt: post.createdAt,
      edited: Boolean(post.editedAt),
      canEdit: mine,
      canDelete: mine || moderator,
    };
  }

  /* ---------------------------------------------------------- batches */

  // The batches whose forum this person can open.
  async batches(user: ClassSessionUser) {
    if (user.role !== 'student') return this.access.batchOptions(user);

    const enrollments = await this.db
      .enrollments()
      .find({
        userId: new ObjectId(user.id),
        status: { $in: ['active', 'completed'] },
      })
      .toArray();

    const batches = await this.db
      .batches()
      .find({ _id: { $in: enrollments.map((e) => e.batchId) } })
      .sort({ createdAt: -1 })
      .toArray();

    const courses = await this.db
      .courses()
      .find({ _id: { $in: batches.map((b) => b.courseId) }, status: 'published' })
      .toArray();

    const title = new Map(courses.map((c) => [c._id.toHexString(), c.title]));

    return {
      rows: batches
        .filter((b) => title.has(b.courseId.toHexString()))
        .map((b) => ({
          id: b._id.toHexString(),
          code: b.code,
          name: b.name,
          courseTitle: title.get(b.courseId.toHexString()) ?? '',
        })),
    };
  }

  /* ------------------------------------------------------------- list */

  async list(
    user: ClassSessionUser,
    batchId: string,
    query: { search?: string; filter?: string; page?: number },
  ) {
    const scope = await this.accessFor(user, batchId);

    const page = Math.max(1, Math.floor(Number(query.page)) || 1);
    const filter: Record<string, any> = { batchId: scope.batchId };

    if (query.filter === 'open') filter.resolved = false;
    else if (query.filter === 'resolved') filter.resolved = true;
    else if (query.filter === 'mine') filter.authorId = user.id;

    const search = String(query.search ?? '').trim().slice(0, 80);

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: pattern }, { body: pattern }];
    }

    const total = await this.db.forumThreads().countDocuments(filter);

    const rows = await this.db
      .forumThreads()
      .find(filter)
      .sort({ pinned: -1, lastPostAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .toArray();

    const avatars = await this.authorAvatars(user, scope.batchId, rows);

    return {
      batch: { id: scope.batchId.toHexString(), code: scope.code },
      moderator: scope.moderator,
      page,
      pageSize: PAGE_SIZE,
      total,
      rows: rows.map((t) => {
        const view = this.threadView(t, user, scope.moderator, avatars);

        // The list shows a short preview, not the whole text.
        return { ...view, body: view.body.slice(0, 200) };
      }),
    };
  }

  /* -------------------------------------------------------------- one */

  private async findThread(id: string) {
    const thread = await this.db
      .forumThreads()
      .findOne({ _id: toObjectId(id, 'Thread') });

    if (!thread) throw new NotFoundException('Thread not found');

    return thread;
  }

  async get(user: ClassSessionUser, id: string) {
    const thread = await this.findThread(id);
    const scope = await this.accessFor(user, thread.batchId);

    const posts = await this.db
      .forumPosts()
      .find({ threadId: thread._id })
      .sort({ createdAt: 1 })
      .limit(MAX_POSTS)
      .toArray();

    const avatars = await this.authorAvatars(user, scope.batchId, [thread, ...posts]);

    return {
      batch: { id: scope.batchId.toHexString(), code: scope.code },
      thread: this.threadView(thread, user, scope.moderator, avatars),
      posts: posts.map((p) => this.postView(p, user, scope.moderator, avatars)),
    };
  }

  /* ------------------------------------------------------------ write */

  async createThread(
    user: ClassSessionUser,
    batchId: string,
    dto: CreateThreadDto,
  ) {
    const scope = await this.accessFor(user, batchId);

    // A student can start 5 threads a minute at most.
    throttle(`forum-thread:${user.id}`, 5, 60_000);

    const now = new Date();

    const doc = {
      batchId: scope.batchId,
      courseId: scope.courseId,
      title: dto.title.trim(),
      body: dto.body.trim(),
      authorId: user.id,
      authorName: user.fullName,
      authorRole: this.roleOf(user),
      pinned: false,
      locked: false,
      resolved: false,
      postCount: 0,
      lastPostAt: now,
      lastPostByName: user.fullName,
      createdAt: now,
      updatedAt: now,
    } as ClassForumThread;

    const result = await this.db.forumThreads().insertOne(doc);
    doc._id = result.insertedId;

    const avatars = await this.authorAvatars(user, scope.batchId, [doc]);

    return { thread: this.threadView(doc, user, scope.moderator, avatars) };
  }

  async reply(user: ClassSessionUser, threadId: string, body: string) {
    const thread = await this.findThread(threadId);
    const scope = await this.accessFor(user, thread.batchId);

    if (thread.locked && !scope.moderator) {
      throw new ForbiddenException('This thread is locked.');
    }

    throttle(`forum-post:${user.id}`, 15, 60_000);

    const now = new Date();

    const doc = {
      threadId: thread._id,
      batchId: thread.batchId,
      body: body.trim(),
      authorId: user.id,
      authorName: user.fullName,
      authorRole: this.roleOf(user),
      createdAt: now,
      updatedAt: now,
    } as ClassForumPost;

    const result = await this.db.forumPosts().insertOne(doc);
    doc._id = result.insertedId;

    await this.db.forumThreads().updateOne(
      { _id: thread._id },
      {
        $inc: { postCount: 1 },
        $set: { lastPostAt: now, lastPostByName: user.fullName, updatedAt: now },
      },
    );

    const avatars = await this.authorAvatars(user, scope.batchId, [doc]);

    return { post: this.postView(doc, user, scope.moderator, avatars) };
  }

  async editThread(user: ClassSessionUser, id: string, dto: UpdateThreadDto) {
    const thread = await this.findThread(id);
    const scope = await this.accessFor(user, thread.batchId);

    if (!this.isMine(user, thread.authorId)) {
      throw new ForbiddenException('You can edit only your own thread.');
    }

    if (dto.title === undefined && dto.body === undefined) {
      throw new BadRequestException('Nothing to change.');
    }

    const now = new Date();
    const set: Record<string, any> = { updatedAt: now, editedAt: now };

    if (dto.title !== undefined) set.title = dto.title.trim();
    if (dto.body !== undefined) set.body = dto.body.trim();

    await this.db.forumThreads().updateOne({ _id: thread._id }, { $set: set });

    const fresh = await this.findThread(id);
    const avatars = await this.authorAvatars(user, scope.batchId, [fresh]);

    return { thread: this.threadView(fresh, user, scope.moderator, avatars) };
  }

  async editPost(user: ClassSessionUser, id: string, body: string) {
    const post = await this.db.forumPosts().findOne({ _id: toObjectId(id, 'Post') });

    if (!post) throw new NotFoundException('Reply not found');

    const scope = await this.accessFor(user, post.batchId);

    if (!this.isMine(user, post.authorId)) {
      throw new ForbiddenException('You can edit only your own reply.');
    }

    const now = new Date();

    await this.db.forumPosts().updateOne(
      { _id: post._id },
      { $set: { body: body.trim(), editedAt: now, updatedAt: now } },
    );

    const fresh = await this.db.forumPosts().findOne({ _id: post._id });

    const avatars = await this.authorAvatars(user, scope.batchId, [fresh!]);

    return { post: this.postView(fresh!, user, scope.moderator, avatars) };
  }

  async setState(
    user: ClassSessionUser,
    id: string,
    dto: ThreadStateDto,
    ip: string,
  ) {
    const thread = await this.findThread(id);
    const scope = await this.accessFor(user, thread.batchId);

    const set: Record<string, any> = {};
    const changed: string[] = [];

    if (dto.pinned !== undefined || dto.locked !== undefined) {
      if (!scope.moderator) {
        throw new ForbiddenException('Only staff can pin or lock a thread.');
      }
    }

    if (dto.resolved !== undefined) {
      if (!scope.moderator && !this.isMine(user, thread.authorId)) {
        throw new ForbiddenException('Only the author or staff can do this.');
      }
    }

    for (const key of ['pinned', 'locked', 'resolved'] as const) {
      if (dto[key] !== undefined && dto[key] !== thread[key]) {
        set[key] = dto[key];
        changed.push(`${key}=${dto[key]}`);
      }
    }

    if (changed.length) {
      // Pin / lock changes are staff actions, so they go to the activity log.
      await this.db
        .forumThreads()
        .updateOne({ _id: thread._id }, { $set: { ...set, updatedAt: new Date() } });

      if (scope.moderator && (set.pinned !== undefined || set.locked !== undefined)) {
        await this.audit.record({
          action: 'forum.thread_updated',
          ...this.audit.actor(user),
          targetType: 'forum_thread',
          targetId: thread._id.toHexString(),
          targetLabel: `${thread.title} (${scope.code})`,
          meta: { changes: changed },
          ip,
        });
      }
    }

    const fresh = await this.findThread(id);
    const avatars = await this.authorAvatars(user, scope.batchId, [fresh]);

    return { thread: this.threadView(fresh, user, scope.moderator, avatars) };
  }

  async removeThread(user: ClassSessionUser, id: string, ip: string) {
    const thread = await this.findThread(id);
    const scope = await this.accessFor(user, thread.batchId);
    const mine = this.isMine(user, thread.authorId);

    if (!scope.moderator && !(mine && thread.postCount === 0)) {
      throw new ForbiddenException(
        mine
          ? 'A thread with replies can be removed only by staff.'
          : 'You cannot remove this thread.',
      );
    }

    const posts = await this.db.forumPosts().find({ threadId: thread._id }).toArray();

    for (const post of posts) {
      await this.db.forumPosts().deleteOne({ _id: post._id });
    }

    await this.db.forumThreads().deleteOne({ _id: thread._id });

    if (scope.moderator && !mine) {
      await this.audit.record({
        action: 'forum.removed',
        ...this.audit.actor(user),
        targetType: 'forum_thread',
        targetId: thread._id.toHexString(),
        targetLabel: `${thread.title} (${scope.code})`,
        meta: { author: thread.authorName, replies: posts.length },
        ip,
      });
    }

    return { success: true };
  }

  async removePost(user: ClassSessionUser, id: string, ip: string) {
    const post = await this.db.forumPosts().findOne({ _id: toObjectId(id, 'Post') });

    if (!post) throw new NotFoundException('Reply not found');

    const scope = await this.accessFor(user, post.batchId);
    const mine = this.isMine(user, post.authorId);

    if (!scope.moderator && !mine) {
      throw new ForbiddenException('You cannot remove this reply.');
    }

    await this.db.forumPosts().deleteOne({ _id: post._id });

    // Keep the reply counter and "last reply" correct.
    const thread = await this.db.forumThreads().findOne({ _id: post.threadId });

    if (thread) {
      const [last] = await this.db
        .forumPosts()
        .find({ threadId: thread._id })
        .sort({ createdAt: -1 })
        .limit(1)
        .toArray();

      await this.db.forumThreads().updateOne(
        { _id: thread._id },
        {
          $set: {
            postCount: Math.max(0, thread.postCount - 1),
            lastPostAt: last ? last.createdAt : thread.createdAt,
            lastPostByName: last ? last.authorName : thread.authorName,
            updatedAt: new Date(),
          },
        },
      );

      if (scope.moderator && !mine) {
        await this.audit.record({
          action: 'forum.removed',
          ...this.audit.actor(user),
          targetType: 'forum_reply',
          targetId: post._id.toHexString(),
          targetLabel: `Reply in "${thread.title}" (${scope.code})`,
          meta: { author: post.authorName },
          ip,
        });
      }
    }

    return { success: true };
  }
}