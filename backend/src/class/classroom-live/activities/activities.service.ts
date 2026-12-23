// backend/src/class/classroom-live/activities/activities.service.ts
//
// Live in-class activities of the classroom (moved from the old
// classroom-backend; MongoDB driver instead of Mongoose, one slug set per batch).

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
import {
  FINER_CHOICES,
  FINER_KEYS,
  stepCount,
  type DesignSwapDefinition,
  type ActivityDefinition,
  type FinerChoice,
  type FinerKey,
} from './activities.definition';
import { LIVE_ACTIVITIES, findLiveActivity } from '../live-registry';
import { LiveEvents } from '../live-events';
import { LiveStore } from '../live-store';
import type { LiveModel, Saved } from '../schemas/live-model';
import {
  DEFAULT_ACTIVITY_SETTINGS,
  type ActivitySettings,
} from '../schemas/live.types';
import type {
  ActivityParticipantDoc,
  ActivityResponseDoc,
  ActivitySessionDoc,
} from '../schemas/live.types';
import {
  toPercents,
  type ActivityAdminView,
  type ActivityPublicView,
  type FinerItemView,
} from './activities.views';
import { isPluginDefinition, kindHandler } from './kinds';

export const ACTIVITY_CHANGED = 'classroom-live.activity.changed';
export interface ActivityChangedEvent {
  slug: string;
}

const QUIZ_ITEM = '_all';
const CARD_ITEM = '_card';
const MATRIX_ITEM = '_matrix';
const KEY_ITEM = '_key';
const PATH_ITEM = '_path';
const SPOT_ITEM = '_spot';
const DESIGN_ITEM = '_design';
const REVIEW_ITEM = '_review';

@Injectable()
export class ActivitiesService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ActivitiesService.name);
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly pending = new Map<string, NodeJS.Timeout>();

  private readonly sessionModel: LiveModel<ActivitySessionDoc>;
  private readonly responseModel: LiveModel<ActivityResponseDoc>;
  private readonly participantModel: LiveModel<ActivityParticipantDoc>;

  constructor(
    private readonly store: LiveStore,
    private readonly emitter: LiveEvents,
  ) {
    this.sessionModel = store.activitySessions;
    this.responseModel = store.activityResponses;
    this.participantModel = store.activityParticipants;
  }

  async onModuleInit() {
    await this.store.ready();
    for (const def of LIVE_ACTIVITIES) {
      await this.sessionModel.updateOne(
        { slug: def.slug },
        {
          $setOnInsert: {
            slug: def.slug,
            status: 'idle',
            currentIndex: -1,
            durationSec: def.defaultDurationSec,
            revealed: [],
          },
        },
        { upsert: true },
      );
      const s = await this.sessionModel.findOne({ slug: def.slug });
      if (s) this.scheduleClose(s);
    }
    this.logger.log(`Activities ready: ${LIVE_ACTIVITIES.map((d) => d.slug).join(', ')}`);
  }

  onModuleDestroy() {
    for (const t of [...this.timers.values(), ...this.pending.values()]) clearTimeout(t);
  }

  listSlugs() {
    return LIVE_ACTIVITIES.map((d) => ({ slug: d.slug, kind: d.kind, title: d.title }));
  }

  /* --------------------------------------------------------------- */
  /* Admin                                                            */
  /* --------------------------------------------------------------- */

  async start(slug: string, durationSec?: number) {
    const { session, def } = await this.load(slug);
    this.requireEnabled(session);
    if (durationSec) session.durationSec = durationSec;
    session.status = 'live';
    if (session.currentIndex < 0) session.currentIndex = 0;
    this.openWindow(session);
    await session.save();
    return this.afterChange(session, def);
  }

  /** FINER: next question. Other kinds: ends the activity. */
  async next(slug: string) {
    const { session, def } = await this.load(slug);
    this.requireEnabled(session);
    if (session.status !== 'live') throw new ForbiddenException('Start the activity first');
    const count = stepCount(def);
    if (session.currentIndex >= count - 1) {
      session.status = 'ended';
      session.windowEndsAt = new Date();
    } else {
      session.currentIndex += 1;
      this.openWindow(session);
    }
    await session.save();
    return this.afterChange(session, def);
  }

  async goto(slug: string, index: number) {
    const { session, def } = await this.load(slug);
    this.requireEnabled(session);
    const count = stepCount(def);
    if (index >= count) throw new BadRequestException('No such question');
    session.status = 'live';
    session.currentIndex = index;
    this.openWindow(session);
    await session.save();
    return this.afterChange(session, def);
  }

  async setTimer(slug: string, durationSec: number) {
    const { session, def } = await this.load(slug);
    session.durationSec = durationSec;
    if (session.status === 'live') this.openWindow(session);
    await session.save();
    return this.afterChange(session, def);
  }

  async closeWindow(slug: string) {
    const { session, def } = await this.load(slug);
    if (session.status === 'live') session.windowEndsAt = new Date();
    await session.save();
    return this.afterChange(session, def);
  }

  async end(slug: string) {
    const { session, def } = await this.load(slug);
    session.status = 'ended';
    session.windowEndsAt = new Date();
    await session.save();
    return this.afterChange(session, def);
  }

  async reset(slug: string) {
    const { session, def } = await this.load(slug);
    await this.responseModel.deleteMany({ sessionSlug: slug });
    await this.participantModel.deleteMany({ sessionSlug: slug });
    session.status = 'idle';
    session.currentIndex = -1;
    session.windowStartedAt = null;
    session.windowEndsAt = null;
    session.revealed = [];
    await session.save();
    return this.afterChange(session, def);
  }

  /** Reveal (or hide again) the correct answer for one item or all. */
  async reveal(slug: string, opts: { itemId?: string; all?: boolean; revealed?: boolean }) {
    const { session, def } = await this.load(slug);
    if (isPluginDefinition(def)) {
      const plugin = kindHandler(def.kind)!;
      const ids = plugin.revealTargets(def).map((t) => t.id);
      if (plugin.revealsResponses) {
        const sent = await this.responseModel.find({ sessionSlug: slug }, { _id: 1, itemId: 1 }).lean();
        ids.push(...sent.filter((r) => plugin.isCard?.(r.itemId)).map((r) => String(r._id)));
      }
      return this.revealPlugin(session, def, ids, opts);
    }
    if (def.kind === 'goal-card' || def.kind === 'path-poll' || def.kind === 'design-swap') {
      throw new BadRequestException('Nothing to reveal');
    }
    // gap-matrix: '_key' = model answer; a response id = "evidence verified" badge
    const ids =
      def.kind === 'gap-matrix'
        ? [
            KEY_ITEM,
            ...(
              await this.responseModel.find({ sessionSlug: slug, itemId: MATRIX_ITEM }, { _id: 1 }).lean()
            ).map((r) => String(r._id)),
          ]
        : def.kind === 'flaw-spot'
          ? def.lines.map((l) => l.id)
          : def.items.map((i) => i.id);
    const show = opts.revealed !== false;

    let target: string[];
    if (opts.all) target = ids;
    else if (opts.itemId && ids.includes(opts.itemId)) target = [opts.itemId];
    else if (!opts.itemId && (def.kind === 'finer' || def.kind === 'speed-quiz') && session.currentIndex >= 0) target = [ids[session.currentIndex]];
    else throw new BadRequestException('Unknown item');

    const set = new Set(session.revealed);
    for (const id of target) (show ? set.add(id) : set.delete(id));
    session.revealed = ids.filter((id) => set.has(id));
    await session.save();
    return this.afterChange(session, def);
  }

  private async revealPlugin(
    session: Saved<ActivitySessionDoc>,
    def: ActivityDefinition,
    ids: string[],
    opts: { itemId?: string; all?: boolean; revealed?: boolean },
  ) {
    if (!ids.length) throw new BadRequestException('Nothing to reveal');
    let target: string[];
    if (opts.all) target = ids;
    else if (opts.itemId && ids.includes(opts.itemId)) target = [opts.itemId];
    else throw new BadRequestException('Unknown item');
    const set = new Set(session.revealed);
    for (const id of target) {
      if (opts.revealed !== false) set.add(id);
      else set.delete(id);
    }
    session.revealed = ids.filter((id) => set.has(id));
    await session.save();
    return this.afterChange(session, def);
  }

  /** Settings of one activity (Classroom Management). Answers are kept. */
  async updateSettings(slug: string, patch: Partial<ActivitySettings>) {
    const { session, def } = await this.load(slug);
    if (!kindHandler(def.kind)?.configurable) throw new BadRequestException('This activity has no settings');
    const next = this.settingsOf(session);
    if (patch.enabled !== undefined) next.enabled = patch.enabled;
    if (patch.results !== undefined) next.results = patch.results;
    if (patch.approveFirst !== undefined) next.approveFirst = patch.approveFirst;
    if (patch.teacherControl !== undefined) next.teacherControl = patch.teacherControl;
    session.settings = next;
    if (!next.enabled && session.status === 'live') {
      session.status = 'ended';
      session.windowEndsAt = new Date();
    }
    await session.save();
    return this.afterChange(session, def);
  }

  async setHidden(slug: string, responseId: string, hidden: boolean) {
    const { session, def } = await this.load(slug);
    const r = await this.responseModel.updateOne(
      { _id: responseId, sessionSlug: slug },
      { $set: { hidden } },
    );
    if (r.matchedCount === 0) throw new NotFoundException('Response not found');
    return this.afterChange(session, def);
  }

  /* --------------------------------------------------------------- */
  /* Students                                                         */
  /* --------------------------------------------------------------- */

  /** Called when a student opens the page — feeds the "Joined" count. */
  async join(slug: string, clientToken: string) {
    await this.load(slug);
    const r = await this.participantModel.updateOne(
      { sessionSlug: slug, clientToken },
      { $setOnInsert: { sessionSlug: slug, clientToken } },
      { upsert: true },
    );
    if ((r as { upsertedCount?: number }).upsertedCount) this.emitChanged(slug);
    return this.publicView(slug, clientToken);
  }

  async respond(
    slug: string,
    dto: { itemId: string; clientToken: string; payload: Record<string, unknown> },
    deviceHash: string,
  ) {
    const { session, def } = await this.load(slug);
    this.requireEnabled(session);
    if (session.status !== 'live') throw new ForbiddenException('The activity has not started yet');
    if (!this.isAccepting(session)) throw new ForbiddenException('Time is up');

    const payload = await this.validatePayload(def, session, dto.itemId, dto.payload, dto.clientToken);

    const plugin = kindHandler(def.kind);
    const voteFor = plugin?.voteTarget?.(dto.itemId);
    if (voteFor && !(await this.responseModel.findOne({ _id: voteFor, sessionSlug: slug, hidden: false }))) {
      throw new NotFoundException('This question is no longer on the wall');
    }
    const waits = this.settingsOf(session).approveFirst && Boolean(plugin?.isCard?.(dto.itemId));

    try {
      await this.responseModel.create({
        sessionSlug: slug,
        itemId: dto.itemId,
        clientToken: dto.clientToken,
        deviceHash,
        payload,
        hidden: waits,
      });
    } catch (err: unknown) {
      if ((err as { code?: number })?.code === 11000) {
        throw new ConflictException('You have already submitted this');
      }
      throw err;
    }
    await this.participantModel.updateOne(
      { sessionSlug: slug, clientToken: dto.clientToken },
      { $setOnInsert: { sessionSlug: slug, clientToken: dto.clientToken } },
      { upsert: true },
    );
    this.emitChanged(slug);
    return this.publicView(slug, dto.clientToken);
  }

  private async validatePayload(
    def: ActivityDefinition,
    session: Saved<ActivitySessionDoc>,
    itemId: string,
    raw: Record<string, unknown>,
    clientToken: string,
  ): Promise<Record<string, string>> {
    const str = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

    if (isPluginDefinition(def)) {
      return kindHandler(def.kind)!.validate({ def, session: this.kindState(session), itemId, raw });
    }

    if (def.kind === 'path-poll') {
      if (itemId !== PATH_ITEM) throw new BadRequestException('Unknown item');
      const out: Record<string, string> = {};
      for (const st of def.steps) {
        const v = str(raw[st.id]);
        if (!st.options.some((o) => o.id === v)) throw new BadRequestException(`Please answer: ${st.label}`);
        out[st.id] = v;
      }
      return out;
    }

    if (def.kind === 'speed-quiz') {
      const item = def.items[session.currentIndex];
      if (!item || item.id !== itemId) throw new ForbiddenException('This question is no longer open');
      const name = str(raw.name);
      if (name.length < 1 || name.length > 24) throw new BadRequestException('Please enter a nickname (max 24)');
      const choice = Number(str(raw.choice));
      if (!Number.isInteger(choice) || choice < 0 || choice >= item.options.length) {
        throw new BadRequestException('Pick one option');
      }
      const durMs = session.durationSec * 1000;
      const ms = Math.max(0, Math.min(durMs, Date.now() - (session.windowStartedAt?.getTime() ?? Date.now())));
      const pts = choice === item.answer ? Math.round(1000 * (1 - ms / durMs / 2)) : 0;
      return { name, choice: String(choice), ms: String(ms), pts: String(pts) };
    }

    if (def.kind === 'flaw-spot') {
      if (itemId !== SPOT_ITEM) throw new BadRequestException('Unknown item');
      const ids = def.lines.map((l) => l.id);
      const flags = [...new Set(str(raw.flags).split(',').map((x) => x.trim()))].filter((x) => ids.includes(x));
      return { flags: ids.filter((id) => flags.includes(id)).join(',') };
    }

    if (def.kind === 'design-swap') {
      if (itemId === DESIGN_ITEM) {
        if (session.currentIndex !== 0) throw new ForbiddenException('Design time is over — now review another group');
        return this.validateDesign(def, raw, str);
      }
      if (itemId === REVIEW_ITEM) {
        if (session.currentIndex !== 1) throw new ForbiddenException('Reviews open after the instructor starts the swap');
        const assigned = await this.assignedDesign(session.slug, clientToken);
        if (!assigned || assigned.id !== str(raw.target)) throw new BadRequestException('This is not the design assigned to you');
        const out: Record<string, string> = { target: assigned.id };
        for (const c of def.checks) {
          const v = str(raw[c.id]);
          if (v !== 'yes' && v !== 'no') throw new BadRequestException(`Please answer: ${c.label}`);
          out[c.id] = v;
        }
        const tip = str(raw.tip);
        if (tip.length > 180) throw new BadRequestException('Please shorten your suggestion (max 180)');
        out.tip = tip;
        return out;
      }
      throw new BadRequestException('Unknown item');
    }

    if (def.kind === 'quiz') {
      if (itemId !== QUIZ_ITEM) throw new BadRequestException('Unknown item');
      const out: Record<string, string> = {};
      for (const item of def.items) {
        const v = str(raw[item.id]);
        if (!def.options.some((o) => o.id === v)) {
          throw new BadRequestException('Please answer every question');
        }
        out[item.id] = v;
      }
      return out;
    }

    if (def.kind === 'finer') {
      const current = def.items[session.currentIndex];
      if (!current || current.id !== itemId) {
        throw new ForbiddenException('This question is no longer open');
      }
      const out: Record<string, string> = {};
      for (const k of FINER_KEYS) {
        const v = str(raw[k]) as FinerChoice;
        if (!FINER_CHOICES.includes(v)) {
          throw new BadRequestException('Please choose Yes, No or Unsure for every letter');
        }
        out[k] = v;
      }
      return out;
    }

    if (def.kind === 'gap-matrix') {
      if (itemId !== MATRIX_ITEM) throw new BadRequestException('Unknown item');
      const out: Record<string, string> = {};
      const group = str(raw.name);
      if (group.length < 2 || group.length > 40) {
        throw new BadRequestException('Please enter your group name (2–40 characters)');
      }
      out.name = group;
      const paperIds = def.papers.map((p) => p.id);
      for (const f of def.fields) {
        const v = str(raw[f.key]);
        if (v.length < 2) throw new BadRequestException(`Please answer: ${f.label}`);
        if (v.length > f.maxLength) {
          throw new BadRequestException(`Please shorten: ${f.label} (max ${f.maxLength})`);
        }
        out[f.key] = v;
        if (f.evidence) {
          const ev = [...new Set(str(raw[`${f.key}__ev`]).split(',').map((x) => x.trim()))].filter((x) =>
            paperIds.includes(x),
          );
          if (!ev.length) {
            throw new BadRequestException(`“${f.label}” needs evidence — tick the paper(s) that show it`);
          }
          out[`${f.key}__ev`] = paperIds.filter((id) => ev.includes(id)).join(',');
        }
      }
      return out;
    }

    // goal-card
    if (itemId !== CARD_ITEM) throw new BadRequestException('Unknown item');
    const out: Record<string, string> = {};
    const name = str(raw.name);
    if (name.length < 2 || name.length > 40) {
      throw new BadRequestException('Please enter your name (2–40 characters)');
    }
    out.name = name;
    for (const f of def.fields) {
      const v = str(raw[f.key]);
      if (v.length < 2) throw new BadRequestException(`Please answer: ${f.label}`);
      if (v.length > f.maxLength) {
        throw new BadRequestException(`Please shorten: ${f.label} (max ${f.maxLength})`);
      }
      out[f.key] = v;
    }
    return out;
  }

  private validateDesign(
    def: DesignSwapDefinition,
    raw: Record<string, unknown>,
    str: (v: unknown) => string,
  ): Record<string, string> {
    const out: Record<string, string> = {};
    const name = str(raw.name);
    if (name.length < 2 || name.length > 40) throw new BadRequestException('Please enter your group name (2–40 characters)');
    out.name = name;
    const scenario = str(raw.scenario);
    if (!def.scenarios.some((sc) => sc.id === scenario)) throw new BadRequestException('Please choose a scenario');
    out.scenario = scenario;
    for (const f of def.fields) {
      const v = str(raw[f.key]);
      if (f.type === 'text') {
        if (v.length < 2) throw new BadRequestException(`Please answer: ${f.label}`);
        if (v.length > (f.maxLength ?? 200)) throw new BadRequestException(`Please shorten: ${f.label}`);
      } else if (f.type === 'choice') {
        if (!(f.options ?? []).includes(v)) throw new BadRequestException(`Please choose: ${f.label}`);
      } else {
        const picked = v.split('|').filter((x) => (f.options ?? []).includes(x));
        if (picked.length < (f.min ?? 1)) throw new BadRequestException(`Please pick at least ${f.min ?? 1}: ${f.label}`);
        out[f.key] = [...new Set(picked)].join('|');
        continue;
      }
      out[f.key] = v;
    }
    return out;
  }

  /** Design-swap: group i reviews the design of group i+1 (in submission order). */
  private async assignedDesign(slug: string, clientToken: string) {
    const designs = await this.responseModel
      .find({ sessionSlug: slug, itemId: DESIGN_ITEM })
      .sort({ createdAt: 1 })
      .lean();
    const visible = designs.filter((d) => !d.hidden);
    const mineIdx = visible.findIndex((d) => d.clientToken === clientToken);
    if (mineIdx < 0 || visible.length < 2) return null;
    const t = visible[(mineIdx + 1) % visible.length];
    const { name, ...values } = t.payload ?? {};
    return { id: String(t._id), name: name ?? '', values };
  }

  /* --------------------------------------------------------------- */
  /* Views                                                            */
  /* --------------------------------------------------------------- */

  async publicView(slug: string, clientToken?: string): Promise<ActivityPublicView> {
    const { session, def } = await this.load(slug);
    const { public: pub } = await this.buildViews(session, def);
    if (clientToken) {
      const mine = await this.responseModel.find({ sessionSlug: slug, clientToken }).lean();
      pub.mine = Object.fromEntries(
        mine.map((m) => {
          const p = { ...(m.payload ?? {}) };
          if (def.kind === 'speed-quiz' && !pub.revealed.includes(m.itemId)) delete p.pts;
          return [m.itemId, p];
        }),
      );
      if (def.kind === 'design-swap' && session.currentIndex === 1 && pub.design) {
        pub.design.assigned = (await this.assignedDesign(slug, clientToken)) ?? null;
      }
    }
    return pub;
  }

  async adminView(slug: string): Promise<ActivityAdminView> {
    const { session, def } = await this.load(slug);
    return (await this.buildViews(session, def)).admin;
  }

  private async buildViews(session: Saved<ActivitySessionDoc>, def: ActivityDefinition) {
    const [responses, participants] = await Promise.all([
      this.responseModel.find({ sessionSlug: session.slug }).sort({ createdAt: 1 }).lean(),
      this.participantModel.find({ sessionSlug: session.slug }).lean(),
    ]);
    const revealed = session.revealed ?? [];

    const base: ActivityPublicView = {
      slug: session.slug,
      kind: def.kind,
      title: def.title,
      status: session.status,
      currentIndex: session.currentIndex,
      accepting: this.isAccepting(session),
      durationSec: session.durationSec,
      windowEndsAt: session.windowEndsAt?.toISOString() ?? null,
      serverNow: new Date().toISOString(),
      revealed,
      stats: { joined: 0, submitted: 0, pending: 0 },
    };
    const admin: ActivityAdminView['admin'] = { participants: participants.length };

    let submitted = 0;
    let publicData: unknown;
    if (isPluginDefinition(def)) {
      const plugin = kindHandler(def.kind)!;
      const result = plugin.view({
        def,
        session: this.kindState(session),
        revealed,
        responses: responses.map((r) => ({
          id: String(r._id),
          itemId: r.itemId,
          clientToken: r.clientToken,
          payload: (r.payload ?? {}) as Record<string, string>,
          hidden: Boolean(r.hidden),
          createdAt: new Date((r as { createdAt?: Date }).createdAt ?? Date.now()).toISOString(),
        })),
      });
      base.data = result.data;
      submitted = result.submitted;
      if (plugin.configurable) {
        base.settings = this.settingsOf(session);
        // The admin view keeps the full results.
        if (base.settings.results === 'after' && base.accepting && plugin.hideResults) {
          publicData = plugin.hideResults(result.data);
        }
      }
      if (result.cards) admin.cards = result.cards;
      admin.revealTargets = plugin.revealTargets(def);
    } else if (def.kind === 'quiz') {
      const all = responses.filter((r) => r.itemId === QUIZ_ITEM);
      submitted = all.length;
      const quizCounts: Record<string, Record<string, number>> = {};
      base.quiz = {
        options: def.options,
        items: def.items.map((item) => {
          const c: Record<string, number> = {};
          def.options.forEach((o) => (c[o.id] = 0));
          for (const r of all) {
            const v = r.payload?.[item.id];
            if (v && v in c) c[v] += 1;
          }
          quizCounts[item.id] = c;
          const isRevealed = revealed.includes(item.id);
          return {
            id: item.id,
            text: item.text,
            hasResponses: all.length > 0,
            percents: toPercents(def.options.map((o) => o.id), c),
            ...(isRevealed ? { answer: item.answer, why: item.why } : {}),
          };
        }),
      };
      admin.quizCounts = quizCounts;
    } else if (def.kind === 'finer') {
      const opened =
        session.status === 'idle' ? -1 : session.status === 'ended' ? def.items.length - 1 : session.currentIndex;
      const items: FinerItemView[] = def.items.map((item, i) => {
        const mine = responses.filter((r) => r.itemId === item.id);
        const tally = Object.fromEntries(
          FINER_KEYS.map((k) => [k, { yes: 0, no: 0, unsure: 0 }]),
        ) as FinerItemView['tally'];
        for (const r of mine) {
          for (const k of FINER_KEYS) {
            const v = r.payload?.[k] as FinerChoice | undefined;
            if (v && v in tally[k as FinerKey]) tally[k as FinerKey][v] += 1;
          }
        }
        return {
          id: item.id,
          question: item.question,
          opened: i <= opened,
          submitted: mine.length,
          tally,
          ...(revealed.includes(item.id) ? { reveal: { expected: item.expected, verdict: item.verdict } } : {}),
        };
      });
      base.finer = { items };
      submitted = session.currentIndex >= 0 ? items[session.currentIndex]?.submitted ?? 0 : 0;
    } else if (def.kind === 'path-poll') {
      const all = responses.filter((r) => r.itemId === PATH_ITEM);
      submitted = all.length;
      const total = all.length || 1;
      base.path = {
        steps: def.steps.map((st) => {
          const c: Record<string, number> = {};
          st.options.forEach((o) => (c[o.id] = 0));
          for (const r of all) {
            const v = r.payload?.[st.id];
            if (v && v in c) c[v] += 1;
          }
          return { id: st.id, label: st.label, options: st.options, percents: toPercents(st.options.map((o) => o.id), c) };
        }),
        links: def.steps.slice(0, -1).flatMap((st, i) => {
          const nxt = def.steps[i + 1];
          const m = new Map<string, number>();
          for (const r of all) {
            const a = r.payload?.[st.id];
            const b = r.payload?.[nxt.id];
            if (a && b) m.set(`${a}|${b}`, (m.get(`${a}|${b}`) ?? 0) + 1);
          }
          return [...m.entries()].map(([k, v]) => {
            const [a, b] = k.split('|');
            return { step: i, from: a, to: b, share: Math.round((v / total) * 1000) / 1000 };
          });
        }),
      };
    } else if (def.kind === 'speed-quiz') {
      const opened =
        session.status === 'idle' ? -1 : session.status === 'ended' ? def.items.length - 1 : session.currentIndex;
      const players = new Map<string, { name: string; score: number }>();
      for (const r of responses) {
        const p = players.get(r.clientToken) ?? { name: '', score: 0 };
        if (r.payload?.name) p.name = r.payload.name;
        if (revealed.includes(r.itemId)) p.score += Number(r.payload?.pts ?? 0);
        players.set(r.clientToken, p);
      }
      const board = [...players.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
      base.speed = {
        current: session.currentIndex,
        items: def.items.map((item, i) => {
          const mine = responses.filter((r) => r.itemId === item.id);
          const c: Record<string, number> = {};
          item.options.forEach((_, k) => (c[String(k)] = 0));
          for (const r of mine) if (r.payload?.choice in c) c[r.payload.choice] += 1;
          const open = i <= opened;
          return {
            id: item.id,
            text: open ? item.text : '',
            options: open ? item.options : [],
            opened: open,
            answered: mine.length,
            percents: toPercents(item.options.map((_, k) => String(k)), c),
            ...(revealed.includes(item.id) ? { answer: item.answer, why: item.why } : {}),
          };
        }),
        leaderboard: board.slice(0, 10).map((p, i) => ({ rank: i + 1, name: p.name || 'Player', score: p.score })),
        players: players.size,
      };
      submitted = session.currentIndex >= 0 ? base.speed.items[session.currentIndex]?.answered ?? 0 : 0;
      admin.leaderboard = board.map((p, i) => ({ rank: i + 1, name: p.name || 'Player', score: p.score }));
    } else if (def.kind === 'flaw-spot') {
      const all = responses.filter((r) => r.itemId === SPOT_ITEM);
      submitted = all.length;
      const c: Record<string, number> = {};
      def.lines.forEach((l) => (c[l.id] = 0));
      for (const r of all) for (const id of String(r.payload?.flags ?? '').split(',')) if (id in c) c[id] += 1;
      base.spot = {
        lines: def.lines.map((l) => ({
          id: l.id,
          text: l.text,
          flagged: all.length ? Math.round((c[l.id] / all.length) * 100) : 0,
          ...(revealed.includes(l.id) ? { reveal: { flaw: l.flaw, why: l.why } } : {}),
        })),
        submissions: all.length,
      };
    } else if (def.kind === 'design-swap') {
      const designs = responses.filter((r) => r.itemId === DESIGN_ITEM);
      const reviews = responses.filter((r) => r.itemId === REVIEW_ITEM);
      const cards = designs.map((r) => {
        const { name, ...values } = r.payload ?? {};
        const id = String(r._id);
        const mine = reviews.filter((v) => v.payload?.target === id);
        const checks = Object.fromEntries(
          def.checks.map((c) => [c.id, mine.length ? Math.round((mine.filter((v) => v.payload?.[c.id] === 'yes').length / mine.length) * 100) : 0]),
        );
        const yes = mine.reduce((sum, v) => sum + def.checks.filter((c) => v.payload?.[c.id] === 'yes').length, 0);
        return {
          id,
          name: name ?? '',
          values,
          createdAt: new Date((r as { createdAt?: Date }).createdAt ?? Date.now()).toISOString(),
          hidden: Boolean(r.hidden),
          reviews: {
            count: mine.length,
            score: mine.length ? Math.round((yes / (mine.length * def.checks.length)) * 100) : null,
            checks,
            tips: mine.map((v) => v.payload?.tip ?? '').filter(Boolean),
          },
        };
      });
      submitted = session.currentIndex === 1 ? reviews.length : designs.length;
      base.design = {
        phase: session.currentIndex < 0 ? 0 : session.currentIndex,
        scenarios: def.scenarios,
        fields: def.fields,
        checks: def.checks,
        cards: cards.filter((c) => !c.hidden).map(({ hidden: _h, ...c }) => c),
      };
      admin.cards = cards.map(({ reviews: _r, ...c }) => c);
    } else if (def.kind === 'gap-matrix') {
      const cards = responses
        .filter((r) => r.itemId === MATRIX_ITEM)
        .map((r) => {
          const { name, ...values } = r.payload ?? {};
          const id = String(r._id);
          return {
            id,
            name: name ?? '',
            values,
            createdAt: new Date((r as { createdAt?: Date }).createdAt ?? Date.now()).toISOString(),
            verified: revealed.includes(id),
            hidden: Boolean(r.hidden),
          };
        });
      submitted = cards.length;
      base.gap = {
        papers: def.papers,
        fields: def.fields,
        cards: cards.filter((c) => !c.hidden).map(({ hidden: _h, ...c }) => c),
        ...(revealed.includes(KEY_ITEM) ? { modelAnswer: def.modelAnswer } : {}),
      };
      admin.cards = cards;
    } else {
      const cards = responses
        .filter((r) => r.itemId === CARD_ITEM)
        .map((r) => {
          const { name, ...values } = r.payload ?? {};
          return {
            id: String(r._id),
            name: name ?? '',
            values,
            createdAt: new Date((r as { createdAt?: Date }).createdAt ?? Date.now()).toISOString(),
            hidden: Boolean(r.hidden),
          };
        });
      submitted = cards.length;
      base.goal = {
        fields: def.fields,
        cards: cards.filter((c) => !c.hidden).map(({ hidden: _h, ...c }) => c),
      };
      admin.cards = cards;
    }

    const joined = Math.max(participants.length, submitted);
    base.stats = { joined, submitted, pending: Math.max(0, joined - submitted) };
    return { public: publicData === undefined ? base : { ...base, data: publicData }, admin: { ...base, admin } as ActivityAdminView };
  }

  /* --------------------------------------------------------------- */
  /* Internals                                                        */
  /* --------------------------------------------------------------- */

  private async load(slug: string) {
    const def = findLiveActivity(slug);
    if (!def) throw new NotFoundException('Activity not found');
    const session = await this.sessionModel.findOne({ slug });
    if (!session) throw new NotFoundException('Activity not found');
    return { session, def };
  }

  private settingsOf(s: Saved<ActivitySessionDoc>): ActivitySettings {
    return { ...DEFAULT_ACTIVITY_SETTINGS, ...(s.settings ?? {}) };
  }

  private requireEnabled(s: Saved<ActivitySessionDoc>) {
    if (!this.settingsOf(s).enabled) throw new ForbiddenException('This activity is turned off in Classroom Management');
  }

  private kindState(s: Saved<ActivitySessionDoc>) {
    return {
      status: s.status,
      currentIndex: s.currentIndex,
      windowStartedAt: s.windowStartedAt ?? null,
      durationSec: s.durationSec,
    };
  }

  private isAccepting(s: Saved<ActivitySessionDoc>) {
    return s.status === 'live' && !!s.windowEndsAt && s.windowEndsAt.getTime() > Date.now();
  }

  private openWindow(s: Saved<ActivitySessionDoc>) {
    const now = new Date();
    s.windowStartedAt = now;
    s.windowEndsAt = new Date(now.getTime() + s.durationSec * 1000);
  }

  private async afterChange(session: Saved<ActivitySessionDoc>, def: ActivityDefinition) {
    this.scheduleClose(session);
    this.emitChanged(session.slug, true);
    return (await this.buildViews(session, def)).admin;
  }

  private scheduleClose(s: Saved<ActivitySessionDoc>) {
    const old = this.timers.get(s.slug);
    if (old) clearTimeout(old);
    this.timers.delete(s.slug);
    if (s.status !== 'live' || !s.windowEndsAt) return;
    const ms = s.windowEndsAt.getTime() - Date.now();
    if (ms <= 0) return;
    this.timers.set(
      s.slug,
      setTimeout(() => {
        this.timers.delete(s.slug);
        this.emitChanged(s.slug, true);
      }, ms + 50),
    );
  }

  /** Coalesce bursts of answers into ~4 broadcasts per second. */
  private emitChanged(slug: string, immediate = false) {
    const fire = () => {
      this.pending.delete(slug);
      this.emitter.emit(ACTIVITY_CHANGED, { slug } satisfies ActivityChangedEvent);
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
}
