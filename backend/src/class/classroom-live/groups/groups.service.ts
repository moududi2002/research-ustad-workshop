// backend/src/class/classroom-live/groups/groups.service.ts
//
// Virtual groups for an online class. Students see only code names; the
// instructor (admin, or the teacher of the class) sees who is who.
//
//   work : join a group (5 open groups at a time), chat, fill in the form
//          together (one writer at a time), submit
//   vote : read the other groups' cards, one vote each
//   ended: votes are shown
//
// The timer only informs: writing stays open until the instructor opens the
// vote. Then every group with its main answer written is submitted as it is, so no
// group loses its work at the last second.
//
// Homework: after the class an admin opens the same activity in the LMS for
// some days. Groups of the class stay together and may improve their answer;
// students without a group choose one. Then a submit is final and shows the
// answer key to that group. At the deadline the vote opens by itself.

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { CLASSROOM_COURSES } from '../../config/class-classroom.config';
import { ClassClassroomService } from '../../services/class-classroom.service';
import type { ClassSessionUser } from '../../types/class.types';
import { LiveEvents } from '../live-events';
import { LiveStore } from '../live-store';
import type { Saved } from '../schemas/live-model';
import type { GroupDoc, GroupMemberDoc, GroupMessageDoc, GroupSessionDoc } from '../schemas/live.types';
import type { GroupControl } from './dto/groups.dto';
import {
  DEFAULT_GROUP_COUNT,
  findGroupActivity,
  GROUP_ACTIVITIES,
  GROUP_MAX,
  GROUP_SIZE,
  GROUPS_SHOWN,
  HOMEWORK_GROUP_COUNT,
  HOMEWORK_MAX_DAYS,
  MULTI_SEP,
  PEN_IDLE_MS,
  pickCodeName,
  type GroupActivity,
} from './groups.config';
import type {
  GroupActivityItem,
  GroupCardView,
  GroupLobbyItem,
  GroupMessageView,
  GroupMonitorView,
  GroupRoomView,
  GroupSharedView,
  GroupStudentView,
} from './groups.views';

type Group = GroupDoc & { _id: { toHexString(): string } };
type Member = GroupMemberDoc & { _id: { toHexString(): string } };
type Message = GroupMessageDoc & { _id: { toHexString(): string } };

export const GROUPS_EVENT = 'classroom-live.groups';
/** What changed: the gateway decides who has to hear about it. */
export type GroupsEvent =
  | { type: 'shared'; slug: string }
  | { type: 'room'; slug: string; groupId: string }
  | { type: 'message'; slug: string; groupId: string; message: GroupMessageView }
  | { type: 'moved'; slug: string; userId: string; groupId: string | null };

const ACCESS_CACHE_MS = 60_000;
const CHAT_GAP_MS = 700;
const HISTORY = 150;
const DUE_CHECK_MS = 5000;

const idOf = (d: { _id: { toHexString(): string } }) => d._id.toHexString();
const tidy = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
const isDuplicate = (e: unknown) => (e as { code?: number })?.code === 11000;

@Injectable()
export class GroupsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GroupsService.name);
  private readonly access = new Map<string, { at: number; take: boolean; present: boolean }>();
  private readonly lastChat = new Map<string, number>();
  private readonly pending = new Map<string, NodeJS.Timeout>();
  // Joining, merging and phase changes of one activity run one after another.
  private readonly queues = new Map<string, Promise<unknown>>();
  /** Deadlines of open homework, so that waiting costs no database reads. */
  private readonly due = new Map<string, number>();
  private dueTimer?: NodeJS.Timeout;

  constructor(
    private readonly store: LiveStore,
    private readonly classroom: ClassClassroomService,
    private readonly events: LiveEvents,
  ) {}

  async onModuleInit() {
    await this.store.ready();
    for (const a of GROUP_ACTIVITIES) {
      await this.store.groupSessions.updateOne(
        { slug: a.slug },
        {
          $setOnInsert: {
            slug: a.slug,
            enabled: true,
            phase: 'idle',
            durationSec: a.defaultDurationSec,
            endsAt: null,
            groupCount: DEFAULT_GROUP_COUNT,
            sealed: false,
            keyShown: false,
          },
        },
        { upsert: true },
      );
      this.watchDue(await this.session(a.slug));
    }
    this.dueTimer = setInterval(() => this.closeDue(), DUE_CHECK_MS);
    this.logger.log(`Group activities ready: ${GROUP_ACTIVITIES.map((a) => a.slug).join(', ')}`);
  }

  onModuleDestroy() {
    clearInterval(this.dueTimer);
  }

  /* ---------------------------------------------------------- access */

  /** take: may join as a student · present: may run the activity. */
  async accessOf(slug: string, user: ClassSessionUser | null) {
    const activity = this.activity(slug);
    if (!user) return { take: false, present: false };
    const key = `${user.id}|${activity.courseKey}|${activity.classSlug}`;
    const hit = this.access.get(key);
    if (hit && Date.now() - hit.at < ACCESS_CACHE_MS) return hit;

    let take = false;
    let present = false;
    try {
      const view = await this.classroom.courseView(activity.courseKey, user);
      take = true;
      present = view.classes.some((c) => c.slug === activity.classSlug && c.canOpen);
    } catch (e) {
      // Not enrolled / not a teacher of this course. A database problem is
      // not an answer, so it is neither hidden nor remembered.
      if (!(e instanceof HttpException)) throw e;
    }
    if (this.access.size > 1000) this.access.clear();
    const entry = { at: Date.now(), take, present };
    this.access.set(key, entry);
    return entry;
  }

  /* --------------------------------------------------------- student */

  /** First visit: the student gets a code name. */
  async enter(slug: string, user: ClassSessionUser): Promise<GroupStudentView> {
    await this.session(slug);
    for (let i = 0; i < 8; i += 1) {
      if (await this.store.groupMembers.findOne({ sessionSlug: slug, userId: user.id })) break;
      const used = new Set((await this.store.groupMembers.find({ sessionSlug: slug }, { code: 1 })).map((m) => m.code));
      try {
        await this.store.groupMembers.create({
          sessionSlug: slug,
          userId: user.id,
          fullName: user.fullName,
          studentId: user.studentId ?? null,
          ...pickCodeName(used),
          groupId: null,
          seat: null,
          vote: null,
          blocked: false,
        });
        this.changed(slug);
        break;
      } catch (e) {
        // same code name taken in this moment, or a second tab: look again
        if (!isDuplicate(e)) throw e;
      }
    }
    return this.studentView(slug, user);
  }

  join(slug: string, user: ClassSessionUser, groupId: string) {
    return this.inOrder(slug, async () => {
      const s = await this.session(slug);
      this.requirePhase(s, 'work', 'Groups are not open right now.');
      const me = await this.member(slug, user);
      if (me.groupId) throw new ConflictException('You are already in a group.');

      const { groups, members } = await this.load(slug);
      if (!this.openGroups(s, groups, members).some((g) => idOf(g) === groupId)) {
        throw new ConflictException('That group just filled up. Please pick another one.');
      }
      await this.sit(me, groupId, members);
      await this.openMore(slug);
      await this.system(slug, groupId, `${me.code} joined`);
      this.events.emit(GROUPS_EVENT, { type: 'moved', slug, userId: user.id, groupId } satisfies GroupsEvent);
      this.roomChanged(slug, groupId);
      return this.studentView(slug, user);
    });
  }

  leave(slug: string, user: ClassSessionUser) {
    return this.inOrder(slug, async () => {
      const s = await this.session(slug);
      this.requirePhase(s, 'work', 'You cannot change your group now.');
      const { me, group } = await this.mine(slug, user);
      if (group.submittedAt) throw new ForbiddenException('Your group has already submitted.');
      if (s.homework && me.fixed) throw new ForbiddenException('You stay in the group you had in the class.');
      await this.unseat(me, group);
      return this.studentView(slug, user);
    });
  }

  async setName(slug: string, user: ClassSessionUser, raw: string) {
    return this.inOrder(slug, async () => {
      const { me, group } = await this.writable(slug, user);
      const name = tidy(raw);
      if (name.length < 2) throw new BadRequestException('Please enter a group name (2–40 characters).');
      if (group.name && group.namedBy !== me.code) throw new ConflictException('Your group already has a name.');
      const { groups } = await this.load(slug);
      if (groups.some((g) => idOf(g) !== idOf(group) && g.name.toLowerCase() === name.toLowerCase())) {
        throw new ConflictException('Another group already uses this name.');
      }
      await this.store.groups.updateOne({ _id: idOf(group) }, { $set: { name, namedBy: me.code } });
      this.roomChanged(slug, idOf(group));
      return this.studentView(slug, user);
    });
  }

  async pen(slug: string, user: ClassSessionUser, action: 'take' | 'release') {
    return this.inOrder(slug, async () => {
      const { me, group } = await this.writable(slug, user);
      if (action === 'release') {
        if (group.pen === me.code) await this.store.groups.updateOne({ _id: idOf(group) }, { $set: { pen: null, penAt: null } });
      } else {
        if (this.penBusy(group, me)) throw new ConflictException(`${group.pen} is writing right now.`);
        await this.store.groups.updateOne({ _id: idOf(group) }, { $set: { pen: me.code, penAt: new Date() } });
      }
      this.roomChanged(slug, idOf(group), false);
      return this.studentView(slug, user);
    });
  }

  /** Saves what the writer typed. Only the student holding the pen may write. */
  async draft(slug: string, user: ClassSessionUser, raw: Record<string, unknown>) {
    const activity = this.activity(slug);
    const { me, group } = await this.writable(slug, user);
    const $set: Record<string, unknown> = { penAt: new Date() };
    const paperIds = activity.papers.map((p) => p.id);
    for (const f of activity.fields) {
      const v = raw[f.key];
      if (typeof v === 'string') {
        // Only offered options are stored for a choice.
        if (f.type === 'choice') $set[`values.${f.key}`] = f.options?.includes(v) ? v : '';
        else if (f.type === 'multi') $set[`values.${f.key}`] = (f.options ?? []).filter((o) => v.split(MULTI_SEP).includes(o)).join(MULTI_SEP);
        else $set[`values.${f.key}`] = v.slice(0, f.maxLength);
      }
      const ev = raw[`${f.key}__ev`];
      if (f.evidence && typeof ev === 'string') {
        $set[`values.${f.key}__ev`] = paperIds.filter((id) => ev.split(',').includes(id)).join(',');
      }
    }
    // The filter re-checks the pen, so a late save cannot overwrite the next writer.
    const r = await this.store.groups.updateOne({ _id: idOf(group), pen: me.code, submittedAt: null }, { $set });
    if (!r.matchedCount) throw new ConflictException('Someone else has the pen now.');
    this.roomChanged(slug, idOf(group));
    return { saved: true };
  }

  async submit(slug: string, user: ClassSessionUser) {
    return this.inOrder(slug, async () => {
      const { me, group } = await this.writable(slug, user);
      const { homework } = await this.session(slug);
      // A final answer must not cut off a member in the middle of a sentence.
      if (homework && this.penBusy(group, me)) {
        throw new ConflictException(`${group.pen} is writing right now. Please wait a moment, then submit.`);
      }
      const missing = this.missing(this.activity(slug), group);
      if (missing.length) throw new BadRequestException(`Still needed: ${missing[0]}`);
      await this.store.groups.updateOne(
        { _id: idOf(group) },
        { $set: { submittedAt: new Date(), submittedBy: me.code, pen: null, penAt: null } },
      );
      await this.system(slug, idOf(group), homework ? `${me.code} submitted the final answer` : `${me.code} submitted your analysis`);
      this.roomChanged(slug, idOf(group));
      return this.studentView(slug, user);
    });
  }

  /** Back to writing, as long as the vote has not started. */
  async reopen(slug: string, user: ClassSessionUser) {
    return this.inOrder(slug, async () => {
      const s = await this.session(slug);
      this.requirePhase(s, 'work', 'The time for changes is over.');
      if (s.homework) throw new ForbiddenException('Your answer is final and cannot be changed.');
      const { me, group } = await this.mine(slug, user);
      await this.store.groups.updateOne({ _id: idOf(group) }, { $set: { submittedAt: null, submittedBy: null } });
      await this.system(slug, idOf(group), `${me.code} opened the form again`);
      this.roomChanged(slug, idOf(group));
      return this.studentView(slug, user);
    });
  }

  async chat(slug: string, user: ClassSessionUser, raw: string): Promise<GroupMessageView> {
    const s = await this.session(slug);
    if (s.phase === 'ended') throw new ForbiddenException('The activity is over.');
    const { me, group } = await this.mine(slug, user);
    const text = raw.trim().slice(0, 400);
    if (!text) throw new BadRequestException('Write a message first.');

    const key = `${slug}|${user.id}`;
    if (Date.now() - (this.lastChat.get(key) ?? 0) < CHAT_GAP_MS) {
      throw new HttpException('One moment, that was very fast.', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (this.lastChat.size > 2000) this.lastChat.clear();
    this.lastChat.set(key, Date.now());

    const doc = await this.store.groupMessages.create({
      sessionSlug: slug,
      groupId: idOf(group),
      userId: user.id,
      code: me.code,
      text,
      hidden: false,
    });
    const message = this.messageView(doc);
    this.events.emit(GROUPS_EVENT, { type: 'message', slug, groupId: idOf(group), message } satisfies GroupsEvent);
    return message;
  }

  async vote(slug: string, user: ClassSessionUser, groupId: string) {
    return this.inOrder(slug, async () => {
      const s = await this.session(slug);
      this.requirePhase(s, 'vote', 'Voting is not open.');
      const me = await this.member(slug, user);
      if (me.groupId === groupId) throw new BadRequestException('Please vote for another group.');
      const target = await this.store.groups.findOne({ _id: groupId, sessionSlug: slug });
      if (!target || !target.submittedAt || target.hidden) throw new NotFoundException('Group not found.');
      await this.store.groupMembers.updateOne({ _id: idOf(me) }, { $set: { vote: groupId } });
      this.changed(slug);
      return this.studentView(slug, user);
    });
  }

  /* ------------------------------------------------------- presenter */

  control(slug: string, action: GroupControl, durationSec?: number) {
    return this.inOrder(slug, async () => {
      const s = await this.session(slug);
      if (!s.enabled) throw new ForbiddenException('Group mode is switched off.');
      // Homework follows its deadline; only the vote is ended by hand.
      if (s.homework && (s.phase === 'work' || !['vote', 'end'].includes(action))) {
        throw new ForbiddenException('This activity is open as homework. Please use Class Activity in the LMS menu.');
      }
      const after = (from: number) => new Date(from + (durationSec ?? s.durationSec) * 1000);

      if (action === 'start') {
        // Only the first start sets the usual time, not a short "back to writing".
        if (durationSec && s.phase === 'idle') s.durationSec = durationSec;
        s.phase = 'work';
        s.endsAt = after(Date.now());
      } else if (action === 'timer') {
        this.requirePhase(s, 'work', 'Start the activity first.');
        // Adds time to what is left.
        s.endsAt = after(Math.max(Date.now(), s.endsAt?.getTime() ?? 0));
      } else if (action === 'merge') {
        this.requirePhase(s, 'work', 'Start the activity first.');
        await this.merge(slug);
        s.sealed = true;
      } else if (action === 'vote') {
        if (s.phase === 'idle') throw new ForbiddenException('Start the activity first.');
        await this.submitOpenDrafts(slug);
        s.phase = 'vote';
        s.endsAt = null;
      } else if (action === 'end') {
        if (s.phase === 'idle') throw new ForbiddenException('Start the activity first.');
        await this.submitOpenDrafts(slug);
        s.phase = 'ended';
        s.endsAt = null;
      } else {
        if (!this.activity(slug).modelAnswer) throw new BadRequestException('This activity has no answer key.');
        s.keyShown = !s.keyShown;
      }
      await s.save();
      if (action === 'start') await this.openMore(slug);
      await this.allRoomsChanged(slug);
      return this.monitor(slug);
    });
  }

  settings(slug: string, patch: { enabled?: boolean; groupCount?: number }) {
    return this.inOrder(slug, async () => {
      const s = await this.session(slug);
      if (s.homework && patch.enabled === false) throw new ForbiddenException('Students are using the groups for homework.');
      if (patch.enabled !== undefined) s.enabled = patch.enabled;
      if (patch.groupCount !== undefined) s.groupCount = patch.groupCount;
      await s.save();
      if (s.phase === 'work') await this.openMore(slug);
      this.changed(slug, true);
      return this.monitor(slug);
    });
  }

  /* -------------------------------------------------------- homework */

  /** Class Activity menu: homework for students, every own activity for staff. */
  async list(user: ClassSessionUser, isAdmin: boolean): Promise<GroupActivityItem[]> {
    const out: GroupActivityItem[] = [];
    for (const a of GROUP_ACTIVITIES) {
      const access = await this.accessOf(a.slug, user);
      const student = user.role === 'student';
      if (student ? !access.take : !access.present) continue;
      const s = await this.session(a.slug);
      if (student && !s.homework) continue;

      const course = CLASSROOM_COURSES.find((c) => c.key === a.courseKey)!;
      const me = student ? await this.store.groupMembers.findOne({ sessionSlug: a.slug, userId: user.id }) : null;
      const group = me?.groupId ? await this.store.groups.findOne({ _id: me.groupId }) : null;
      out.push({
        slug: a.slug,
        title: a.title,
        course: course.course,
        batch: course.batch,
        classLabel: `Class ${a.classSlug.replace('class-', '')}`,
        phase: s.phase,
        homework: this.homeworkView(s),
        group: group ? { name: group.name || `Group ${group.number}`, submitted: Boolean(group.submittedAt) } : null,
        voted: Boolean(me?.vote),
        ...(student
          ? {}
          : {
              staff: {
                stats: (await this.sharedView(a.slug)).stats,
                monitorHref: `${course.href}/${a.classSlug}/groups`,
                canManage: isAdmin,
              },
            }),
      });
    }
    return out;
  }

  homework(slug: string, action: 'open' | 'due' | 'close', dueAt?: string) {
    return this.inOrder(slug, async () => {
      const s = await this.session(slug);
      if (action === 'open') await this.openHomework(s, this.dueDate(dueAt));
      else if (!s.homework || s.phase !== 'work') throw new ForbiddenException('The activity is not open for answers.');
      else if (action === 'close') await this.closeHomework(s);
      else {
        const date = this.dueDate(dueAt);
        s.homework = { ...s.homework, dueAt: date };
        s.endsAt = date;
        await s.save();
      }
      this.watchDue(s);
      if (action === 'open') await this.openMore(slug);
      await this.allRoomsChanged(slug);
      return this.monitor(slug);
    });
  }

  private dueDate(raw?: string): Date {
    const at = raw ? new Date(raw) : null;
    if (!at || Number.isNaN(at.getTime())) throw new BadRequestException('Please choose a deadline.');
    if (at.getTime() <= Date.now()) throw new BadRequestException('The deadline must be in the future.');
    if (at.getTime() > Date.now() + HOMEWORK_MAX_DAYS * 86_400_000) {
      throw new BadRequestException(`The deadline can be at most ${HOMEWORK_MAX_DAYS} days away.`);
    }
    return at;
  }

  /** Keeps groups, texts and chats. Answers and votes of the class are set aside. */
  private async openHomework(s: Saved<GroupSessionDoc>, dueAt: Date) {
    if (s.homework) throw new ConflictException('This activity is already open.');
    if (s.phase === 'idle') throw new ForbiddenException('Please run this activity in the class first.');
    const { groups, members } = await this.load(s.slug);
    for (const g of groups) {
      const { name, values, submittedAt, submittedBy, verified } = g;
      await this.store.groups.updateOne(
        { _id: idOf(g) },
        {
          $set: {
            pen: null,
            penAt: null,
            ...(submittedAt
              ? { classAnswer: { name, values, submittedAt, submittedBy, verified }, submittedAt: null, submittedBy: null, verified: false }
              : {}),
          },
        },
      );
    }
    for (const m of members) {
      if (!m.groupId && !m.vote) continue;
      await this.store.groupMembers.updateOne(
        { _id: idOf(m) },
        { $set: { ...(m.groupId ? { fixed: true } : {}), ...(m.vote ? { classVote: m.vote, vote: null } : {}) } },
      );
    }
    Object.assign(s, {
      enabled: true,
      phase: 'work',
      endsAt: dueAt,
      sealed: false,
      keyShown: false,
      homework: { openedAt: new Date(), dueAt },
    });
    await s.save();
  }

  /**
   * Deadline: open answers are handed in and the vote starts. A group that
   * left its new version unfinished keeps the answer it gave in the class.
   */
  private async closeHomework(s: Saved<GroupSessionDoc>) {
    const { groups } = await this.load(s.slug);
    const activity = this.activity(s.slug);
    for (const g of groups) {
      if (g.submittedAt || !g.classAnswer) continue;
      const old = g.classAnswer;
      const same = [...new Set([...Object.keys(old.values), ...Object.keys(g.values)])].every(
        (k) => (old.values[k] ?? '') === (g.values[k] ?? ''),
      );
      if (same || this.missing(activity, g).length) {
        await this.store.groups.updateOne({ _id: idOf(g) }, { $set: { ...old, pen: null, penAt: null } });
      }
    }
    await this.submitOpenDrafts(s.slug);
    s.phase = 'vote';
    s.endsAt = null;
    await s.save();
  }

  private watchDue(s: GroupSessionDoc) {
    if (s.homework && s.phase === 'work') this.due.set(s.slug, s.homework.dueAt.getTime());
    else this.due.delete(s.slug);
  }

  private closeDue() {
    for (const [slug, at] of this.due) {
      if (Date.now() < at) continue;
      this.inOrder(slug, async () => {
        const s = await this.session(slug);
        // The deadline may have moved while this waited for its turn.
        if (s.homework && s.phase === 'work' && s.homework.dueAt.getTime() <= Date.now()) {
          await this.closeHomework(s);
          await this.allRoomsChanged(slug);
        }
        this.watchDue(s);
      }).catch((e) => this.logger.error(`Homework of ${slug} could not be closed, trying again`, e as Error));
    }
  }

  private homeworkView(s: GroupSessionDoc) {
    return s.homework ? { openedAt: s.homework.openedAt.toISOString(), dueAt: s.homework.dueAt.toISOString() } : null;
  }

  /** Deletes the groups, chats and code names of this activity. */
  reset(slug: string) {
    return this.inOrder(slug, async () => {
      const s = await this.session(slug);
      const members = await this.store.groupMembers.find({ sessionSlug: slug });
      await Promise.all([
        this.store.groupMessages.deleteMany({ sessionSlug: slug }),
        this.store.groupMembers.deleteMany({ sessionSlug: slug }),
        this.store.groups.deleteMany({ sessionSlug: slug }),
      ]);
      Object.assign(s, { phase: 'idle', endsAt: null, sealed: false, keyShown: false, homework: null });
      await s.save();
      this.watchDue(s);
      for (const m of members) {
        this.events.emit(GROUPS_EVENT, { type: 'moved', slug, userId: m.userId, groupId: null } satisfies GroupsEvent);
      }
      this.changed(slug, true);
      return this.monitor(slug);
    });
  }

  async flags(slug: string, groupId: string, patch: { hidden?: boolean; verified?: boolean }) {
    this.activity(slug);
    const $set: Record<string, boolean> = {};
    if (patch.hidden !== undefined) $set.hidden = patch.hidden;
    if (patch.verified !== undefined) $set.verified = patch.verified;
    const r = await this.store.groups.updateOne({ _id: groupId, sessionSlug: slug }, { $set });
    if (!r.matchedCount) throw new NotFoundException('Group not found.');
    this.roomChanged(slug, groupId);
    return this.monitor(slug);
  }

  /** Blocks a student: out of the group, no chat and no joining. */
  block(slug: string, memberId: string, blocked: boolean) {
    return this.inOrder(slug, async () => {
      const m = (await this.store.groupMembers.findOne({ _id: memberId, sessionSlug: slug })) as Saved<GroupMemberDoc> | null;
      if (!m) throw new NotFoundException('Student not found.');
      const group = m.groupId ? await this.store.groups.findOne({ _id: m.groupId }) : null;
      await this.store.groupMembers.updateOne({ _id: memberId }, { $set: { blocked } });
      if (blocked && group) await this.unseat(m, group);
      this.events.emit(GROUPS_EVENT, { type: 'moved', slug, userId: m.userId, groupId: blocked ? null : m.groupId } satisfies GroupsEvent);
      this.changed(slug);
      return this.monitor(slug);
    });
  }

  async hideMessage(slug: string, messageId: string, hidden: boolean) {
    const msg = await this.store.groupMessages.findOne({ _id: messageId, sessionSlug: slug });
    if (!msg) throw new NotFoundException('Message not found.');
    await this.store.groupMessages.updateOne({ _id: messageId }, { $set: { hidden } });
    this.events.emit(GROUPS_EVENT, {
      type: 'message',
      slug,
      groupId: msg.groupId,
      message: this.messageView({ ...msg, hidden }),
    } satisfies GroupsEvent);
    return this.monitorMessages(slug, msg.groupId);
  }

  /* ----------------------------------------------------------- views */

  /** The same for everybody: phase, open groups, cards. No real names. */
  async sharedView(slug: string): Promise<GroupSharedView> {
    const activity = this.activity(slug);
    const s = await this.session(slug);
    const { groups, members } = await this.load(slug);
    const count = this.counter(members);
    const active = groups.filter((g) => count(g) > 0);
    const showCards = s.phase === 'vote' || s.phase === 'ended';
    const votes = (g: Group) => members.filter((m) => m.vote === idOf(g)).length;

    return {
      slug,
      kind: activity.kind,
      enabled: s.enabled,
      phase: s.phase,
      endsAt: s.endsAt?.toISOString() ?? null,
      homework: this.homeworkView(s),
      durationSec: s.durationSec,
      serverNow: new Date().toISOString(),
      size: GROUP_SIZE,
      max: GROUP_MAX,
      fields: activity.fields,
      stats: {
        students: members.length,
        seated: members.filter((m) => m.groupId).length,
        groups: active.length,
        full: active.filter((g) => count(g) >= GROUP_SIZE).length,
        submitted: groups.filter((g) => g.submittedAt).length,
        votes: members.filter((m) => m.vote).length,
      },
      lobby:
        s.phase === 'work'
          ? this.openGroups(s, groups, members)
              .slice(0, GROUPS_SHOWN)
              .map((g): GroupLobbyItem => ({
                id: idOf(g),
                number: g.number,
                name: g.name,
                count: count(g),
                seats: count(g) >= GROUP_SIZE ? GROUP_MAX : GROUP_SIZE,
                emojis: this.seated(members, idOf(g)).map((m) => m.emoji),
              }))
          : [],
      board: active.map((g) => ({
        id: idOf(g),
        number: g.number,
        name: g.name,
        count: count(g),
        emojis: this.seated(members, idOf(g)).map((m) => m.emoji),
        filled: activity.fields.filter((f) => (g.values[f.key] ?? '').trim().length >= 2).length,
        total: activity.fields.length,
        submitted: Boolean(g.submittedAt),
      })),
      cards: showCards
        ? groups
            .filter((g) => g.submittedAt && !g.hidden)
            .map((g): GroupCardView => ({
              id: idOf(g),
              number: g.number,
              name: g.name,
              values: g.values,
              verified: g.verified,
              ...(s.phase === 'ended' ? { votes: votes(g) } : {}),
            }))
        : [],
      // Homework: nobody can change an answer any more once the vote is open.
      ...(activity.modelAnswer && (s.keyShown || (s.homework && showCards)) ? { modelAnswer: activity.modelAnswer } : {}),
    };
  }

  /** The page of one student. user null: not logged in. */
  async studentView(slug: string, user: ClassSessionUser | null): Promise<GroupStudentView> {
    const shared = await this.sharedView(slug);
    const access = await this.accessOf(slug, user);
    if (!user || !access.take) return { shared, login: Boolean(user), allowed: false, me: null, room: null, messages: [] };

    const me = await this.store.groupMembers.findOne({ sessionSlug: slug, userId: user.id });
    if (!me) return { shared, login: true, allowed: true, me: null, room: null, messages: [] };
    const [room, messages] = me.groupId
      ? await Promise.all([this.roomView(slug, me.groupId), this.messages(slug, me.groupId)])
      : [null, []];
    return {
      shared,
      login: true,
      allowed: true,
      me: {
        code: me.code,
        emoji: me.emoji,
        blocked: me.blocked,
        vote: me.vote,
        canLeave: !(shared.homework && me.fixed),
      },
      room,
      messages: messages.map((m) => this.messageView(m)),
    };
  }

  /** What the members of one group share. Code names only. */
  async roomView(slug: string, groupId: string): Promise<GroupRoomView | null> {
    const activity = this.activity(slug);
    const [s, g, members] = await Promise.all([
      this.session(slug),
      this.store.groups.findOne({ _id: groupId, sessionSlug: slug }),
      this.store.groupMembers.find({ sessionSlug: slug, groupId }),
    ]);
    if (!g) return null;
    const list = this.seated(members, groupId);
    return {
      id: groupId,
      number: g.number,
      name: g.name,
      namedBy: g.namedBy,
      members: list.map((m) => ({ code: m.code, emoji: m.emoji, paper: this.paperOf(activity, m.seat ?? 0) })),
      values: g.values,
      pen: g.pen,
      penAt: g.penAt?.toISOString() ?? null,
      submittedAt: g.submittedAt?.toISOString() ?? null,
      submittedBy: g.submittedBy,
      verified: g.verified,
      fromClass: Boolean(s.homework && g.classAnswer),
      ...(activity.modelAnswer && s.homework && g.submittedAt ? { modelAnswer: activity.modelAnswer } : {}),
    };
  }

  /** For the instructor only: real names behind the code names. */
  async monitor(slug: string): Promise<GroupMonitorView> {
    const shared = await this.sharedView(slug);
    const s = await this.session(slug);
    const { groups, members } = await this.load(slug);
    const person = (m: Member) => ({
      id: idOf(m),
      code: m.code,
      emoji: m.emoji,
      fullName: m.fullName,
      studentId: m.studentId,
      blocked: m.blocked,
    });
    const inUse = groups.filter((g) => g.submittedAt || members.some((m) => m.groupId === idOf(g)));
    return {
      shared,
      groupCount: s.groupCount,
      sealed: s.sealed,
      keyShown: s.keyShown,
      groups: inUse.map((g) => ({
        id: idOf(g),
        number: g.number,
        name: g.name,
        members: this.seated(members, idOf(g)).map(person),
        values: g.values,
        filled: shared.board.find((b) => b.id === idOf(g))?.filled ?? 0,
        submittedAt: g.submittedAt?.toISOString() ?? null,
        hidden: g.hidden,
        verified: g.verified,
        fromClass: Boolean(s.homework && g.classAnswer),
        votes: members.filter((m) => m.vote === idOf(g)).length,
      })),
      waiting: members.filter((m) => !m.groupId).map(person),
    };
  }

  async monitorMessages(slug: string, groupId: string) {
    this.activity(slug);
    const [messages, members] = await Promise.all([
      this.messages(slug, groupId),
      this.store.groupMembers.find({ sessionSlug: slug }),
    ]);
    const name = new Map(members.map((m) => [m.userId, m.fullName]));
    return messages.map((m) => ({
      id: idOf(m),
      code: m.code,
      fullName: m.userId ? (name.get(m.userId) ?? '') : '',
      text: m.text,
      at: (m.createdAt ?? new Date()).toISOString(),
      system: !m.userId,
      hidden: m.hidden,
    }));
  }

  groupOf(slug: string, userId: string) {
    return this.store.groupMembers.findOne({ sessionSlug: slug, userId }).then((m) => m?.groupId ?? null);
  }

  /* -------------------------------------------------------- internals */

  private activity(slug: string): GroupActivity {
    const a = findGroupActivity(slug);
    if (!a) throw new NotFoundException('Activity not found');
    return a;
  }

  private async session(slug: string) {
    this.activity(slug);
    const s = await this.store.groupSessions.findOne({ slug });
    if (!s) throw new NotFoundException('Activity not found');
    return s;
  }

  private async load(slug: string): Promise<{ groups: Group[]; members: Member[] }> {
    const [groups, members] = await Promise.all([
      this.store.groups.find({ sessionSlug: slug }).sort({ number: 1 }),
      this.store.groupMembers.find({ sessionSlug: slug }).sort({ createdAt: 1 }),
    ]);
    return { groups, members };
  }

  private messages(slug: string, groupId: string) {
    return this.store.groupMessages
      .find({ sessionSlug: slug, groupId })
      .sort({ createdAt: 1 })
      .then((all) => all.slice(-HISTORY));
  }

  private requirePhase(s: GroupSessionDoc, phase: GroupSessionDoc['phase'], text: string) {
    if (!s.enabled || s.phase !== phase) throw new ForbiddenException(text);
    if (phase === 'work' && s.homework && s.homework.dueAt.getTime() <= Date.now()) {
      throw new ForbiddenException('The deadline has passed.');
    }
  }

  private async member(slug: string, user: ClassSessionUser): Promise<Member> {
    const me = await this.store.groupMembers.findOne({ sessionSlug: slug, userId: user.id });
    if (!me) throw new ForbiddenException('Please open the activity page again.');
    if (me.blocked) throw new ForbiddenException('Your instructor has paused your access to this activity.');
    return me;
  }

  private async mine(slug: string, user: ClassSessionUser): Promise<{ me: Member; group: Group }> {
    const me = await this.member(slug, user);
    const group = me.groupId ? await this.store.groups.findOne({ _id: me.groupId }) : null;
    if (!group) throw new ForbiddenException('Please join a group first.');
    return { me, group };
  }

  /** My group, while its form can still be changed. */
  private async writable(slug: string, user: ClassSessionUser) {
    const s = await this.session(slug);
    this.requirePhase(s, 'work', 'The time for changes is over.');
    const r = await this.mine(slug, user);
    if (r.group.submittedAt) throw new ForbiddenException('Your group has already submitted.');
    return r;
  }

  private penBusy(g: Group, me: Member) {
    return Boolean(g.pen && g.pen !== me.code && g.penAt && Date.now() - g.penAt.getTime() < PEN_IDLE_MS);
  }

  /** Can take new members. Homework: a group that answered in the class cannot. */
  private isOpen(s: GroupSessionDoc, g: Group) {
    return !g.submittedAt && !g.hidden && !(s.homework && g.classAnswer);
  }

  private counter(members: Member[]) {
    const n = new Map<string, number>();
    for (const m of members) if (m.groupId) n.set(m.groupId, (n.get(m.groupId) ?? 0) + 1);
    return (g: Group) => n.get(idOf(g)) ?? 0;
  }

  private seated<T extends GroupMemberDoc>(members: T[], groupId: string): T[] {
    return members.filter((m) => m.groupId === groupId).sort((a, b) => (a.seat ?? 0) - (b.seat ?? 0));
  }

  private paperOf(activity: GroupActivity, seat: number) {
    return activity.papers.length ? activity.papers[seat % activity.papers.length].id : '';
  }

  /**
   * Groups a student can join now. Until every group has GROUP_SIZE members
   * these are the first unfilled ones; after that the spare seats open.
   */
  private openGroups(s: GroupSessionDoc, groups: Group[], members: Member[]): Group[] {
    const count = this.counter(members);
    const open = groups.filter((g) => this.isOpen(s, g));
    const bySize = (a: Group, b: Group) => count(a) - count(b) || a.number - b.number;
    if (s.sealed) {
      const started = open.filter((g) => count(g) > 0 && count(g) < GROUP_MAX).sort(bySize);
      return (started.length ? started : open.filter((g) => count(g) === 0)).slice(0, GROUPS_SHOWN);
    }
    const unfilled = open.filter((g) => count(g) < GROUP_SIZE);
    if (unfilled.length) return unfilled.slice(0, GROUPS_SHOWN);
    return open.filter((g) => count(g) < GROUP_MAX).sort(bySize).slice(0, GROUPS_SHOWN);
  }

  /** Keeps GROUPS_SHOWN unfilled groups open, up to the group limit. */
  private async openMore(slug: string) {
    const s = await this.session(slug);
    const { groups, members } = await this.load(slug);
    const count = this.counter(members);
    let unfilled = groups.filter((g) => this.isOpen(s, g) && count(g) < GROUP_SIZE).length;
    const limit = s.homework ? Math.max(s.groupCount, HOMEWORK_GROUP_COUNT) : s.groupCount;
    let number = groups.reduce((n, g) => Math.max(n, g.number), 0);
    while (!s.sealed && unfilled < GROUPS_SHOWN && number < limit) {
      number += 1;
      unfilled += 1;
      await this.store.groups.create({
        sessionSlug: slug,
        number,
        name: '',
        namedBy: null,
        values: {},
        pen: null,
        penAt: null,
        submittedAt: null,
        submittedBy: null,
        hidden: false,
        verified: false,
      });
    }
    this.changed(slug);
  }

  private async sit(m: Member, groupId: string, members: Member[]) {
    const taken = new Set(members.filter((x) => x.groupId === groupId).map((x) => x.seat));
    for (let seat = 0; seat < GROUP_MAX; seat += 1) {
      if (taken.has(seat)) continue;
      try {
        await this.store.groupMembers.updateOne({ _id: idOf(m) }, { $set: { groupId, seat } });
        return;
      } catch (e) {
        if (!isDuplicate(e)) throw e;
      }
    }
    throw new ConflictException('That group just filled up. Please pick another one.');
  }

  private async unseat(m: Member, group: Group) {
    const slug = m.sessionSlug;
    const groupId = idOf(group);
    await this.store.groupMembers.updateOne({ _id: idOf(m) }, { $set: { groupId: null, seat: null } });
    const left = await this.store.groupMembers.find({ sessionSlug: slug, groupId });
    if (!left.length && !group.submittedAt && !group.classAnswer) {
      // Empty again: the next students start with a clean group.
      await this.store.groups.updateOne(
        { _id: groupId },
        { $set: { name: '', namedBy: null, values: {}, pen: null, penAt: null } },
      );
      await this.store.groupMessages.deleteMany({ sessionSlug: slug, groupId });
    } else {
      if (group.pen === m.code) await this.store.groups.updateOne({ _id: groupId }, { $set: { pen: null, penAt: null } });
      await this.system(slug, groupId, `${m.code} left`);
    }
    this.events.emit(GROUPS_EVENT, { type: 'moved', slug, userId: m.userId, groupId: null } satisfies GroupsEvent);
    this.roomChanged(slug, groupId);
  }

  /** Students who sit alone move into the smallest other group. */
  private async merge(slug: string) {
    const { groups, members } = await this.load(slug);
    const open = groups.filter((g) => !g.submittedAt && !g.hidden);
    for (const from of open) {
      const count = this.counter(members);
      if (count(from) !== 1) continue;
      const target = open
        .filter((g) => g !== from && count(g) > 0 && count(g) < GROUP_MAX)
        .sort((a, b) => count(a) - count(b) || a.number - b.number)[0];
      if (!target) continue;
      const m = members.find((x) => x.groupId === idOf(from))!;
      await this.unseat(m, from);
      await this.sit(m, idOf(target), members);
      m.groupId = idOf(target);
      m.seat = (await this.store.groupMembers.findOne({ _id: idOf(m) }))?.seat ?? null;
      await this.system(slug, idOf(target), `${m.code} joined`);
      this.events.emit(GROUPS_EVENT, { type: 'moved', slug, userId: m.userId, groupId: idOf(target) } satisfies GroupsEvent);
    }
  }

  private missing(activity: GroupActivity, g: Group): string[] {
    const out: string[] = [];
    if (g.name.length < 2) out.push('group name');
    for (const f of activity.fields) {
      const v = (g.values[f.key] ?? '').trim();
      if (v.length < 2 || (f.type === 'multi' && v.split(MULTI_SEP).length < (f.min ?? 1))) out.push(f.label);
      else if (f.evidence && !g.values[`${f.key}__ev`]) out.push(`evidence for “${f.label}”`);
    }
    return out;
  }

  /** Time is over: groups that wrote the main answer are submitted as they are. */
  private async submitOpenDrafts(slug: string) {
    const { mainField } = this.activity(slug);
    const { groups, members } = await this.load(slug);
    const count = this.counter(members);
    for (const g of groups) {
      if (g.submittedAt || !count(g) || (g.values[mainField] ?? '').trim().length < 2) continue;
      await this.store.groups.updateOne(
        { _id: idOf(g) },
        { $set: { submittedAt: new Date(), submittedBy: null, name: g.name || `Group ${g.number}`, pen: null, penAt: null } },
      );
    }
  }

  private async system(slug: string, groupId: string, text: string) {
    const doc = await this.store.groupMessages.create({ sessionSlug: slug, groupId, userId: null, code: '', text, hidden: false });
    this.events.emit(GROUPS_EVENT, { type: 'message', slug, groupId, message: this.messageView(doc) } satisfies GroupsEvent);
  }

  private messageView(m: Message): GroupMessageView {
    return {
      id: idOf(m),
      code: m.code,
      text: m.hidden ? '' : m.text,
      at: (m.createdAt ?? new Date()).toISOString(),
      system: !m.userId,
      hidden: m.hidden,
    };
  }

  private inOrder<T>(slug: string, work: () => Promise<T>): Promise<T> {
    this.activity(slug);
    const run = (this.queues.get(slug) ?? Promise.resolve()).then(work, work);
    this.queues.set(slug, run.catch(() => undefined));
    return run;
  }

  private async allRoomsChanged(slug: string) {
    const { groups, members } = await this.load(slug);
    const count = this.counter(members);
    for (const g of groups) if (count(g)) this.roomChanged(slug, idOf(g), false);
    this.changed(slug, true);
  }

  private roomChanged(slug: string, groupId: string, shared = true) {
    this.events.emit(GROUPS_EVENT, { type: 'room', slug, groupId } satisfies GroupsEvent);
    if (shared) this.changed(slug);
  }

  /** Many changes at once become about two broadcasts per second. */
  private changed(slug: string, now = false) {
    const fire = () => {
      this.pending.delete(slug);
      this.events.emit(GROUPS_EVENT, { type: 'shared', slug } satisfies GroupsEvent);
    };
    const waiting = this.pending.get(slug);
    if (now) {
      if (waiting) clearTimeout(waiting);
      fire();
    } else if (!waiting) {
      this.pending.set(slug, setTimeout(fire, 400));
    }
  }
}
