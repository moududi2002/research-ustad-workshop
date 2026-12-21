// backend/src/class/classroom-live/icebreaker/icebreaker.service.ts
//
// Live ice-breakers of the classroom (moved from the old classroom-backend;
// MongoDB driver instead of Mongoose, one slug set per batch).

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { IcebreakerDefinition } from './icebreaker.definition';
import { LIVE_ICEBREAKERS, findLiveIcebreaker } from '../live-registry';
import { LiveEvents } from '../live-events';
import { LiveStore } from '../live-store';
import type { LiveModel, Saved } from '../schemas/live-model';
import type { IcebreakerResponseDoc, IcebreakerSessionDoc } from '../schemas/live.types';
import {
  countWords,
  toCloud,
  toPercents,
  type IcebreakerAdminView,
  type IcebreakerPublicView,
  type QuestionResultPublic,
} from './icebreaker.views';
import type { IcebreakerRespondDto } from './dto/icebreaker.dto';

export const ICEBREAKER_CHANGED = 'classroom-live.icebreaker.changed';

export interface IcebreakerChangedEvent {
  slug: string;
}

@Injectable()
export class IcebreakerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(IcebreakerService.name);
  /** fires a "changed" event the moment an answer window closes */
  private readonly timers = new Map<string, NodeJS.Timeout>();

  private readonly sessionModel: LiveModel<IcebreakerSessionDoc>;
  private readonly responseModel: LiveModel<IcebreakerResponseDoc>;

  constructor(
    private readonly store: LiveStore,
    private readonly emitter: LiveEvents,
  ) {
    this.sessionModel = store.icebreakerSessions;
    this.responseModel = store.icebreakerResponses;
  }

  /* --------------------------------------------------------------- */
  /* Lifecycle — make sure every defined session exists              */
  /* --------------------------------------------------------------- */

  async onModuleInit() {
    await this.store.ready();
    for (const def of LIVE_ICEBREAKERS) {
      await this.sessionModel.updateOne(
        { slug: def.slug },
        {
          $setOnInsert: {
            slug: def.slug,
            status: 'idle',
            currentIndex: -1,
            durationSec: def.defaultDurationSec,
          },
        },
        { upsert: true },
      );
      const s = await this.sessionModel.findOne({ slug: def.slug });
      if (s) this.scheduleClose(s);
    }
    this.logger.log(
      `Ice-breakers ready: ${LIVE_ICEBREAKERS.map((d) => d.slug).join(', ')}`,
    );
  }

  onModuleDestroy() {
    for (const t of this.timers.values()) clearTimeout(t);
    this.timers.clear();
  }

  /* --------------------------------------------------------------- */
  /* Admin actions                                                    */
  /* --------------------------------------------------------------- */

  /** Opens the first question and starts its timer. */
  async start(slug: string, durationSec?: number) {
    const { session, def } = await this.load(slug);
    if (durationSec) session.durationSec = durationSec;
    session.status = 'live';
    if (session.currentIndex < 0) session.currentIndex = 0;
    this.openWindow(session);
    await session.save();
    return this.afterChange(session, def);
  }

  /** Moves every student to the next question (ends after the last). */
  async next(slug: string) {
    const { session, def } = await this.load(slug);
    if (session.status !== 'live') {
      throw new ForbiddenException('Start the ice-breaker first');
    }
    if (session.currentIndex >= def.questions.length - 1) {
      session.status = 'ended';
      session.questionEndsAt = new Date();
    } else {
      session.currentIndex += 1;
      this.openWindow(session);
    }
    await session.save();
    return this.afterChange(session, def);
  }

  async goto(slug: string, index: number) {
    const { session, def } = await this.load(slug);
    if (index >= def.questions.length) {
      throw new BadRequestException('No such question');
    }
    session.status = 'live';
    session.currentIndex = index;
    this.openWindow(session);
    await session.save();
    return this.afterChange(session, def);
  }

  /** Restarts the current question's answer window with a new length. */
  async setTimer(slug: string, durationSec: number) {
    const { session, def } = await this.load(slug);
    session.durationSec = durationSec;
    if (session.status === 'live') this.openWindow(session);
    await session.save();
    return this.afterChange(session, def);
  }

  /** Stops accepting answers for the current question right now. */
  async closeWindow(slug: string) {
    const { session, def } = await this.load(slug);
    if (session.status === 'live') session.questionEndsAt = new Date();
    await session.save();
    return this.afterChange(session, def);
  }

  async end(slug: string) {
    const { session, def } = await this.load(slug);
    session.status = 'ended';
    session.questionEndsAt = new Date();
    await session.save();
    return this.afterChange(session, def);
  }

  /** Deletes every answer and returns to the waiting state. */
  async reset(slug: string) {
    const { session, def } = await this.load(slug);
    await this.responseModel.deleteMany({ sessionSlug: slug });
    session.status = 'idle';
    session.currentIndex = -1;
    session.questionStartedAt = null;
    session.questionEndsAt = null;
    await session.save();
    return this.afterChange(session, def);
  }

  async setHidden(slug: string, responseId: string, hidden: boolean) {
    const { session, def } = await this.load(slug);
    const res = await this.responseModel.updateOne(
      { _id: responseId, sessionSlug: slug },
      { $set: { hidden } },
    );
    if (res.matchedCount === 0) throw new NotFoundException('Answer not found');
    return this.afterChange(session, def);
  }

  /* --------------------------------------------------------------- */
  /* Student                                                          */
  /* --------------------------------------------------------------- */

  async respond(slug: string, dto: IcebreakerRespondDto, deviceHash: string) {
    const { session, def } = await this.load(slug);
    const q = def.questions[session.currentIndex];

    if (session.status !== 'live' || !q) {
      throw new ForbiddenException('Responses are not open yet');
    }
    if (q.id !== dto.questionId) {
      throw new ForbiddenException('This question is no longer open');
    }
    if (!this.isAccepting(session)) {
      throw new ForbiddenException('Time is up for this question');
    }

    let optionId: string | null = null;
    let text: string | null = null;

    if (q.type === 'single') {
      if (!dto.optionId || !q.options?.some((o) => o.id === dto.optionId)) {
        throw new BadRequestException('Please choose one of the options');
      }
      optionId = dto.optionId;
    } else {
      text = (dto.text ?? '').replace(/\s+/g, ' ').trim();
      const max = q.maxLength ?? 140;
      if (text.length < 3) throw new BadRequestException('Please write a few words');
      if (text.length > max) {
        throw new BadRequestException(`Please keep it under ${max} characters`);
      }
    }

    try {
      await this.responseModel.create({
        sessionSlug: slug,
        questionId: q.id,
        clientToken: dto.clientToken,
        deviceHash,
        optionId,
        text,
        hidden: false,
      });
    } catch (err: unknown) {
      if ((err as { code?: number })?.code === 11000) {
        throw new ConflictException('You have already answered this question');
      }
      throw err;
    }

    this.emitChanged(slug);
    return this.publicView(slug, dto.clientToken);
  }

  /* --------------------------------------------------------------- */
  /* Views                                                            */
  /* --------------------------------------------------------------- */

  async publicView(slug: string, clientToken?: string): Promise<IcebreakerPublicView> {
    const { session, def } = await this.load(slug);
    const view = await this.buildViews(session, def);
    const out: IcebreakerPublicView = view.public;
    if (clientToken) {
      const mine = await this.responseModel
        .find({ sessionSlug: slug, clientToken })
        .select('questionId')
        .lean();
      out.answered = mine.map((m) => m.questionId);
    }
    return out;
  }

  async adminView(slug: string): Promise<IcebreakerAdminView> {
    const { session, def } = await this.load(slug);
    return (await this.buildViews(session, def)).admin;
  }

  listSlugs(): string[] {
    return LIVE_ICEBREAKERS.map((d) => d.slug);
  }

  /* --------------------------------------------------------------- */
  /* Internals                                                        */
  /* --------------------------------------------------------------- */

  private async load(slug: string) {
    const def = findLiveIcebreaker(slug);
    if (!def) throw new NotFoundException('Ice-breaker not found');
    const session = await this.sessionModel.findOne({ slug });
    if (!session) throw new NotFoundException('Ice-breaker not found');
    return { session, def };
  }

  private isAccepting(session: Saved<IcebreakerSessionDoc>): boolean {
    return (
      session.status === 'live' &&
      !!session.questionEndsAt &&
      session.questionEndsAt.getTime() > Date.now()
    );
  }

  private openWindow(session: Saved<IcebreakerSessionDoc>) {
    const now = new Date();
    session.questionStartedAt = now;
    session.questionEndsAt = new Date(now.getTime() + session.durationSec * 1000);
  }

  private afterChange(session: Saved<IcebreakerSessionDoc>, def: IcebreakerDefinition) {
    this.scheduleClose(session);
    this.emitChanged(session.slug, true);
    return this.buildViews(session, def).then((v) => v.admin);
  }

  /** Broadcast when the current answer window runs out. */
  private scheduleClose(session: Saved<IcebreakerSessionDoc>) {
    const old = this.timers.get(session.slug);
    if (old) clearTimeout(old);
    this.timers.delete(session.slug);

    if (session.status !== 'live' || !session.questionEndsAt) return;
    const ms = session.questionEndsAt.getTime() - Date.now();
    if (ms <= 0) return;

    const t = setTimeout(() => {
      this.timers.delete(session.slug);
      this.emitChanged(session.slug, true);
    }, ms + 50);
    this.timers.set(session.slug, t);
  }

  /* Answers can arrive in bursts — coalesce broadcasts to ~4 per second. */
  private pending = new Map<string, NodeJS.Timeout>();

  private emitChanged(slug: string, immediate = false) {
    const fire = () => {
      this.pending.delete(slug);
      this.emitter.emit(ICEBREAKER_CHANGED, { slug } satisfies IcebreakerChangedEvent);
    };
    if (immediate) {
      const p = this.pending.get(slug);
      if (p) clearTimeout(p);
      fire();
      return;
    }
    if (this.pending.has(slug)) return;
    this.pending.set(slug, setTimeout(fire, 250));
  }

  private async buildViews(
    session: Saved<IcebreakerSessionDoc>,
    def: IcebreakerDefinition,
  ): Promise<{ public: IcebreakerPublicView; admin: IcebreakerAdminView }> {
    const responses = await this.responseModel
      .find({ sessionSlug: session.slug })
      .sort({ createdAt: 1 })
      .lean();

    const opened =
      session.status === 'idle'
        ? -1
        : session.status === 'ended'
          ? def.questions.length - 1
          : session.currentIndex;

    const results: Record<string, QuestionResultPublic> = {};
    const totals: Record<string, number> = {};
    const counts: Record<string, Record<string, number>> = {};
    const texts: IcebreakerAdminView['admin']['texts'] = {};
    const wordCounts: IcebreakerAdminView['admin']['wordCounts'] = {};

    def.questions.forEach((q, i) => {
      const mine = responses.filter((r) => r.questionId === q.id);
      if (q.type === 'single') {
        const c: Record<string, number> = {};
        for (const o of q.options ?? []) c[o.id] = 0;
        for (const r of mine) if (r.optionId && r.optionId in c) c[r.optionId] += 1;
        counts[q.id] = c;
        totals[q.id] = mine.length;
        if (i <= opened) {
          results[q.id] = {
            kind: 'choice',
            hasResponses: mine.length > 0,
            percents: toPercents((q.options ?? []).map((o) => o.id), c),
          };
        }
      } else {
        const visible = mine.filter((r) => !r.hidden && r.text);
        texts[q.id] = mine.map((r) => ({
          id: String(r._id),
          text: r.text ?? '',
          hidden: r.hidden,
          createdAt: new Date((r as { createdAt?: Date }).createdAt ?? Date.now()).toISOString(),
        }));
        totals[q.id] = mine.length;
        const wc = countWords(visible.map((r) => r.text as string));
        wordCounts[q.id] = wc.slice(0, 80);
        if (i <= opened) {
          results[q.id] = {
            kind: 'text',
            hasResponses: visible.length > 0,
            words: toCloud(wc),
          };
        }
      }
    });

    const pub: IcebreakerPublicView = {
      slug: session.slug,
      title: def.title,
      status: session.status,
      currentIndex: session.currentIndex,
      accepting: this.isAccepting(session),
      durationSec: session.durationSec,
      questionStartedAt: session.questionStartedAt?.toISOString() ?? null,
      questionEndsAt: session.questionEndsAt?.toISOString() ?? null,
      serverNow: new Date().toISOString(),
      questions: def.questions.map((q) => ({
        id: q.id,
        type: q.type,
        label: q.label,
        prompt: q.prompt,
        visual: q.visual,
        options: q.options,
        maxLength: q.maxLength,
      })),
      results,
    };

    return {
      public: pub,
      admin: { ...pub, admin: { totals, counts, texts, wordCounts } },
    };
  }
}
