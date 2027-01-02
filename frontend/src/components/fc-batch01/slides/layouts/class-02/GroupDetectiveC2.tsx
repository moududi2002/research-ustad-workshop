// src/components/fc-batch01/slides/layouts/class-02/GroupDetectiveC2.tsx
'use client';

// Activity 03 with virtual groups: brief → live group board → vote → winners.
// Class 03 uses the same slide with its own words and brief (GroupDesignerC3).
// The audience sees this slide, so it shows group names and code animals only.
// Real names are on the instructor's page ("Monitor").

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiAward,
  FiBarChart2,
  FiCheck,
  FiChevronLeft,
  FiExternalLink,
  FiGitMerge,
  FiKey,
  FiPlay,
  FiPlus,
  FiShield,
  FiUsers,
} from 'react-icons/fi';
import type { C2DetectiveSlide } from '@/data/fc-batch01/class-02/slide-types';
import type { GroupBoardItem, GroupCardView, GroupSharedView } from '@/data/fc-batch01/live/group-types';
import type { LiveLink } from '@/data/fc-batch01/types';
import { usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { groupAdminPost, groupControl, type GroupControl } from '@/lib/fc-batch01/group-client';
import { useHasAdminToken, useOrigin } from '@/lib/fc-batch01/useIcebreaker';
import { cn } from '@/lib/utils';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { groupTexts } from '../../../live/groups/group-texts';
import ActivityHeader from '../../primitives/ActivityHeader';
import SlideFrame from '../../primitives/SlideFrame';
import { SmallButton } from '../activities/Activity1Slide';
import { AnswerKey, EvidenceChips, ZoomCard } from './DetectiveC2';

const STEPS = [
  ['Scan, log in and join a group', 2],
  ['First one in names the group', 1],
  ['Read one paper each', 5],
  ['Chat and write one analysis', 10],
  ['Vote for another group', 7],
] as const;

export type GroupTitles = Record<GroupSharedView['phase'], string>;
const TITLES: GroupTitles = {
  idle: 'Work in a virtual group from your own phone or computer. Everyone gets a code name, so nobody sees who is who.',
  work: 'Read your paper, talk in the group chat, and write one analysis together. Every gap needs a paper as evidence.',
  vote: 'Read the gaps and vote for the most convincing one. You cannot vote for your own group.',
  ended: 'These gaps convinced the class most. Let us check the evidence together.',
};

type LiveProps = { shared: GroupSharedView; apply: (v: GroupSharedView) => void; offsetMs: number };

export default function GroupDetectiveC2({ slide, ...live }: { slide: C2DetectiveSlide } & LiveProps) {
  return (
    <GroupSlide {...live} slide={slide} titles={TITLES} modelAnswer={slide.modelAnswer} brief={<Brief slide={slide} shared={live.shared} />} />
  );
}

export function GroupSlide({
  slide,
  titles,
  brief,
  modelAnswer,
  tool,
  shared,
  apply,
  offsetMs,
}: LiveProps & {
  slide: { live?: LiveLink; activity: number; title: string; minutes: number };
  titles: GroupTitles;
  brief: React.ReactNode;
  modelAnswer?: C2DetectiveSlide['modelAnswer'];
  /** one more button, which opens `node` over the slide */
  tool?: { label: string; icon: React.ReactNode; node: React.ReactNode };
}) {
  const live = slide.live!;
  const text = groupTexts(shared.kind);
  const origin = useOrigin();
  const canControl = useHasAdminToken();
  const joinUrl = origin ? `${origin}${live.joinPath}` : '';
  const { busy, error, run } = usePresenterAction();
  const [overlay, setOverlay] = useState<'qr' | 'key' | 'tool' | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const zoomed = shared.cards.find((c) => c.id === zoom) ?? null;
  const { phase, stats } = shared;

  const control = (action: GroupControl, durationSec?: number, ask?: string) => {
    if (ask && !window.confirm(ask)) return;
    void run(action, async () => apply((await groupControl(live.slug, action, durationSec)).shared));
  };
  const button = (action: GroupControl, label: string, icon: React.ReactNode, primary = false, sec?: number, ask?: string) => (
    <SmallButton key={label} primary={primary} busy={busy !== null} icon={icon} onClick={() => control(action, sec, ask)}>
      {label}
    </SmallButton>
  );

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-10"
      overlay={
        <AnimatePresence>
          {overlay === 'qr' && joinUrl && (
            <StageOverlay key="qr" onClose={() => setOverlay(null)}>
              <QrBig url={joinUrl} note="Everyone joins with their own LMS login" />
            </StageOverlay>
          )}
          {overlay === 'tool' && tool && (
            <StageOverlay key="tool" onClose={() => setOverlay(null)}>
              {tool.node}
            </StageOverlay>
          )}
          {overlay === 'key' && modelAnswer && (
            <StageOverlay key="key" onClose={() => setOverlay(null)}>
              <AnswerKey
                items={modelAnswer}
                canControl={canControl}
                onPhones={Boolean(shared.modelAnswer)}
                busy={busy === 'key'}
                onSend={() => control('key')}
                onClose={() => setOverlay(null)}
              />
            </StageOverlay>
          )}
          {zoomed && (
            <StageOverlay key="zoom" onClose={() => setZoom(null)}>
              <ZoomCard
                card={zoomed}
                fields={shared.fields}
                mainField={text.main}
                title={text.write.replace('Our', 'Group')}
                verify={text.verify}
                verified={text.verified}
                canControl={canControl}
                busy={busy === 'verify'}
                onVerify={() =>
                  void run('verify', async () =>
                    apply((await groupAdminPost(live.slug, `/groups/${zoomed.id}`, { verified: !zoomed.verified })).shared),
                  )
                }
                onClose={() => setZoom(null)}
              />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      <ActivityHeader
        activity={slide.activity}
        title={slide.title}
        instruction={titles[phase]}
        minutes={slide.minutes}
        status={
          phase === 'vote' ? (
            <span className="rounded-full bg-highlight/10 px-3 py-1 text-[12px] font-bold text-highlight">Voting is open</span>
          ) : phase === 'work' && shared.homework ? (
            <span className="rounded-full bg-highlight/10 px-3 py-1 text-[12px] font-bold text-highlight">Open in the LMS</span>
          ) : (
            <LiveStatusPill status={phase === 'work' ? 'live' : phase} endsAt={shared.endsAt} offsetMs={offsetMs} />
          )
        }
        aside={<QrBadge url={joinUrl} onOpen={() => setOverlay('qr')} label="Scan · everyone joins" />}
      />

      <div className="mt-4 h-[392px]">
        {phase === 'idle' && brief}
        {phase === 'work' && <Board items={shared.board} stats={stats} />}
        {phase === 'vote' && <VoteCards main={text.main} cards={shared.cards} onOpen={setZoom} />}
        {phase === 'ended' && <Podium main={text.main} cards={shared.cards} onOpen={setZoom} />}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-4">
        <p className="min-w-0 text-[13px] text-foreground-subtle">
          {error ? (
            <span className="font-semibold text-danger">{error}</span>
          ) : phase === 'vote' ? (
            <>
              <Num>{stats.votes}</Num> of <Num>{stats.seated}</Num> students voted
            </>
          ) : (
            <>
              <Num>{stats.seated}</Num> students in <Num>{stats.groups}</Num> groups · <Num>{stats.submitted}</Num> submitted
            </>
          )}
        </p>
        <div className="flex shrink-0 gap-2">
          {tool && (
            <SmallButton onClick={() => setOverlay('tool')} icon={tool.icon}>
              {tool.label}
            </SmallButton>
          )}
          {modelAnswer && (
            <SmallButton onClick={() => setOverlay('key')} icon={<FiKey />}>
              Answer key
            </SmallButton>
          )}
          {canControl && (
            <>
              <a
                href={live.joinPath.replace(/\/activity-\d+$/, '/groups')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-[13px] font-semibold text-foreground-muted hover:border-accent! hover:text-accent"
              >
                <FiExternalLink className="h-3.5 w-3.5" /> Monitor
              </a>
              {phase === 'idle' && button('start', `Start · ${Math.round(shared.durationSec / 60)} min`, <FiPlay />, true)}
              {phase === 'work' && !shared.homework && [
                button('merge', 'Merge small groups', <FiGitMerge />, false, undefined, 'Move students who are alone or in pairs into other small groups?'),
                button('timer', '5 more minutes', <FiPlus />, false, 300),
                button('vote', 'Open voting', <FiBarChart2 />, true, undefined, text.closeAsk),
              ]}
              {phase === 'vote' && [
                !shared.homework && button('start', 'Back to writing', <FiChevronLeft />, false, 300),
                button('end', 'Show winners', <FiAward />, true),
              ]}
              {phase === 'ended' && button('vote', 'Open voting again', <FiChevronLeft />)}
            </>
          )}
        </div>
      </div>
    </SlideFrame>
  );
}

const Num = ({ children }: { children: React.ReactNode }) => (
  <span className="font-mono font-semibold text-foreground">{children}</span>
);

/* ------------------------------------------------------------------ */

function Brief({ slide, shared }: { slide: C2DetectiveSlide; shared: GroupSharedView }) {
  return (
    <div className="grid h-full grid-cols-[1.15fr_1fr] gap-4">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <h3 className="font-serif text-[22px]">How it works</h3>
        <ol className="mt-4 space-y-3.5">
          {STEPS.map(([label, min], i) => (
            <li key={label} className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-[16px] font-bold text-white">{i + 1}</span>
              <span className="flex-1 text-[18px] font-semibold leading-snug">{label}</span>
              <span className="font-mono text-[15px] font-semibold text-highlight">{min} min</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-teal-700 to-teal-900 p-5 text-center text-white shadow-sm">
          <p className="text-[44px] leading-none tracking-[0.12em]" aria-hidden>
            🦉🦊🐼
          </p>
          <p className="mt-3 font-serif text-[25px] leading-tight">Three code names, one team</p>
          <p className="mt-1.5 max-w-[380px] text-[15px] leading-snug text-white/85">
            Classmates see “Curious Owl”, never your real name. Only the instructor knows who is who.
          </p>
          {shared.stats.students > 0 && (
            <p className="mt-3 rounded-full bg-white/15 px-4 py-1.5 text-[15px] font-semibold">{shared.stats.students} students are ready</p>
          )}
        </div>
        <div className="rounded-2xl border-2 border-danger/40! bg-danger/[0.04] px-5 py-4">
          <p className="flex items-center gap-2 text-[14px] font-bold text-danger">
            <FiShield aria-hidden /> The detective’s rule
          </p>
          <p className="mt-1 text-[17px] font-semibold leading-snug">{slide.rule}</p>
        </div>
      </div>
    </div>
  );
}

function Board({ items, stats }: { items: GroupBoardItem[]; stats: GroupSharedView['stats'] }) {
  const shown = items.filter((g) => g.count > 0);
  if (!shown.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-border bg-surface-muted/60 text-center">
        <FiUsers className="h-10 w-10 text-accent" aria-hidden />
        <p className="mt-4 font-serif text-[28px]">Groups are open. Scan the QR code to join.</p>
        <p className="mt-1 text-[16px] text-foreground-muted">{stats.students} students have a code name</p>
      </div>
    );
  }
  const cols = shown.length <= 8 ? 4 : 5;
  const rows = Math.max(shown.length <= 8 ? 2 : 3, Math.ceil(shown.length / cols));
  return (
    <ul className="grid h-full gap-2.5" style={{ gridTemplateColumns: `repeat(${cols},minmax(0,1fr))`, gridTemplateRows: `repeat(${rows},minmax(0,1fr))` }}>
      {shown.map((g) => (
        <motion.li
          key={g.id}
          layout
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className={cn('flex min-h-0 flex-col justify-between overflow-hidden rounded-xl border px-3.5 py-2', g.submitted ? 'border-accent! bg-accent-soft' : 'border-border bg-surface')}
        >
          <div className="flex items-center gap-2">
            <span className="font-mono text-[12px] text-foreground-subtle">{g.number}</span>
            <span className="min-w-0 flex-1 truncate text-[16px] font-bold leading-tight">{g.name || `Group ${g.number}`}</span>
            {g.submitted && <FiCheck className="h-4 w-4 shrink-0 text-accent" aria-label="Submitted" />}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[18px] leading-none" aria-label={`${g.count} members`}>
              {g.emojis.join('')}
            </span>
            <span className="font-mono text-[12px] text-foreground-muted">{g.submitted ? 'Submitted' : `${g.filled}/${g.total}`}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-border/60">
            <motion.div className="h-full rounded-full bg-accent" initial={false} animate={{ width: `${g.submitted ? 100 : (g.filled / Math.max(1, g.total)) * 100}%` }} />
          </div>
        </motion.li>
      ))}
    </ul>
  );
}

function VoteCards({ main, cards, onOpen }: { main: string; cards: GroupCardView[]; onOpen: (id: string) => void }) {
  if (!cards.length) return <Empty />;
  const cols = cards.length <= 6 ? 3 : cards.length <= 12 ? 4 : 5;
  const rows = Math.max(2, Math.ceil(cards.length / cols));
  return (
    <ul className="grid h-full gap-2.5" style={{ gridTemplateColumns: `repeat(${cols},minmax(0,1fr))`, gridTemplateRows: `repeat(${rows},minmax(0,1fr))` }}>
      {cards.map((c, i) => (
        <motion.li key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.6) }} className="min-h-0">
          <button
            type="button"
            onClick={() => onOpen(c.id)}
            className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-surface px-3.5 py-2.5 text-left shadow-sm hover:border-accent!"
          >
            <span className="flex w-full items-center">
              <span className="min-w-0 flex-1 truncate text-[15px] font-bold leading-tight text-accent">{c.name}</span>
              {rows < 4 && <EvidenceChips ids={c.values[`${main}__ev`] ?? ''} />}
            </span>
            <span className={cn('mt-1 leading-snug', rows > 3 ? 'line-clamp-2 text-[13px]' : rows > 2 ? 'line-clamp-3 text-[14px]' : 'line-clamp-5 text-[16px]')}>
              {c.values[main]}
            </span>
          </button>
        </motion.li>
      ))}
    </ul>
  );
}

function Podium({ main, cards, onOpen }: { main: string; cards: GroupCardView[]; onOpen: (id: string) => void }) {
  if (!cards.length) return <Empty />;
  const sorted = [...cards].sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0) || a.number - b.number);
  const top = sorted.slice(0, 3);
  const rest = sorted.slice(3);
  // Groups with the same number of votes share a place.
  const place = (c: GroupCardView) => sorted.filter((x) => (x.votes ?? 0) > (c.votes ?? 0)).length + 1;
  return (
    <div className="flex h-full flex-col gap-3">
      <ul className="grid min-h-0 flex-1 grid-cols-3 gap-4">
        {top.map((c, i) => (
          <motion.li key={c.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + (top.length - 1 - i) * 0.5 }} className="min-h-0">
            <button
              type="button"
              onClick={() => onOpen(c.id)}
              className={cn('flex h-full w-full flex-col overflow-hidden rounded-2xl border-2 bg-surface p-5 text-left shadow-sm', place(c) === 1 ? 'border-highlight!' : 'border-border! hover:border-accent!')}
            >
              <span className="flex items-center gap-3">
                <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-serif text-[22px] text-white', place(c) === 1 ? 'bg-highlight' : 'bg-accent')}>{place(c)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-serif text-[22px] leading-tight">{c.name}</span>
                  <span className="text-[14px] font-semibold text-foreground-muted">
                    {c.votes ?? 0} {c.votes === 1 ? 'vote' : 'votes'}
                  </span>
                </span>
              </span>
              <span className="mt-3 line-clamp-5 text-[17px] leading-snug">{c.values[main]}</span>
              <span className="mt-auto pt-2 text-[13px] text-foreground-muted">
                {c.values[`${main}__ev`] && 'Evidence'} <EvidenceChips ids={c.values[`${main}__ev`] ?? ''} />
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
      {rest.length > 0 && (
        <ul className="flex max-h-[76px] shrink-0 flex-wrap gap-2 overflow-hidden">
          {rest.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onOpen(c.id)} className="rounded-full border border-border bg-surface px-3 py-1 text-[13px] hover:border-accent!">
                {c.name} <span className="font-mono font-semibold text-foreground-muted">{c.votes ?? 0}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const Empty = () => (
  <div className="flex h-full items-center justify-center rounded-2xl border border-border bg-surface-muted/60 text-[17px] text-foreground-muted">
    No group has submitted yet.
  </div>
);
