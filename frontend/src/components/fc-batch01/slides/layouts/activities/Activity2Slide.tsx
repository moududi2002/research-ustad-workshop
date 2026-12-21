// src/components/fc-batch01/slides/layouts/activities/Activity2Slide.tsx
'use client';

// Activity 2 — FINER Check (live).
// The admin starts it; questions go to phones one at a time. The board
// shows Joined / Submitted / Pending and the Yes-No-Unsure tally per
// letter. "Reveal answer" sends the expected verdict + reasons to every
// phone; "Next question" moves everyone on.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiCheck, FiChevronRight, FiEye, FiLock, FiX } from 'react-icons/fi';
import type { ActivityFinerSlide } from '@/data/fc-batch01/types';
import {
  FINER_KEYS,
  FINER_WORDS,
  type ActivityPublicView,
  type FinerItemView,
} from '@/data/fc-batch01/live/activity-types';
import SlideFrame from '../../primitives/SlideFrame';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay, StatTrio } from '../../../live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useSlideLive } from './useSlideLive';
import { FinerLocal } from './FinerLocal';
import { SmallButton } from './Activity1Slide';
import { cn } from '@/lib/utils';

const CHOICE_COLORS = { yes: '#0f766e', no: '#e11d48', unsure: '#d97706' } as const;

export function ActivityFiner({ slide }: { slide: ActivityFinerSlide }) {
  const live = useSlideLive(slide.live);
  if (live.mode === 'offline' || !live.view?.finer) return <FinerLocal slide={slide} />;
  return <FinerLive slide={slide} live={live} view={live.view} />;
}

function FinerLive({
  slide,
  live,
  view,
}: {
  slide: ActivityFinerSlide;
  live: ReturnType<typeof useSlideLive>;
  view: ActivityPublicView;
}) {
  const [qrOpen, setQrOpen] = useState(false);
  const { busy, error, run } = usePresenterAction();
  const items = view.finer!.items;
  const current = Math.max(0, view.currentIndex);
  const [picked, setPicked] = useState<number | null>(null);
  const shown = picked ?? current;
  const item = items[shown];
  const slug = slide.live!.slug;
  const isCurrent = shown === current && view.status === 'live';
  const revealed = Boolean(item?.reveal);
  const isLast = current >= items.length - 1;

  const stats =
    shown === current
      ? view.stats
      : { joined: view.stats.joined, submitted: item.submitted, pending: Math.max(0, view.stats.joined - item.submitted) };

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-11"
      overlay={
        <AnimatePresence>
          {qrOpen && live.joinUrl && (
            <StageOverlay onClose={() => setQrOpen(false)}>
              <QrBig url={live.joinUrl} />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      <ActivityHeader
        activity={slide.activity}
        badge={slide.badge}
        title={slide.title}
        instruction={slide.instruction}
        minutes={slide.minutes}
        status={<LiveStatusPill status={live.mode} endsAt={view.windowEndsAt} offsetMs={live.offsetMs} />}
        aside={<QrBadge url={live.joinUrl} onOpen={() => setQrOpen(true)} />}
      />

      <div className="mt-4 grid grid-cols-[280px_1fr] gap-5">
        {/* -------- question list -------- */}
        <div className="space-y-2.5">
          {items.map((q, i) => {
            const state =
              view.status === 'idle'
                ? 'upcoming'
                : i === current && view.status === 'live'
                  ? 'live'
                  : q.opened
                    ? 'done'
                    : 'upcoming';
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  if (state === 'upcoming' && live.canControl && view.status !== 'idle') {
                    void run(`goto${i}`, () => activityAdmin(slug, 'goto', { index: i }));
                    setPicked(null);
                  } else if (q.opened) setPicked(i === current ? null : i);
                }}
                className={cn(
                  'w-full rounded-2xl border p-3 text-left text-[13.5px] leading-snug transition-all',
                  i === shown && view.status !== 'idle'
                    ? 'border-accent! bg-accent text-white shadow-md'
                    : 'border-border bg-surface text-foreground hover:border-accent/50!',
                )}
              >
                <span className="mb-1 flex items-center justify-between">
                  <span className={cn('font-mono text-[11px]', i === shown && view.status !== 'idle' ? 'text-white/75' : 'text-foreground-subtle')}>
                    Question {String(i + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                      state === 'live' && 'bg-highlight text-white',
                      state === 'done' && (i === shown ? 'bg-white/20 text-white' : 'bg-accent-soft text-accent'),
                      state === 'upcoming' && 'text-foreground-subtle',
                    )}
                  >
                    {state === 'live' ? 'Live' : state === 'done' ? (q.reveal ? 'Revealed' : 'Closed') : <FiLock className="inline h-3 w-3" />}
                  </span>
                </span>
                {q.question}
              </button>
            );
          })}
        </div>

        {/* -------- board -------- */}
        <div className="flex h-[470px] flex-col rounded-3xl border border-border bg-surface px-5 py-4 shadow-sm">
          {view.status === 'idle' ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center text-foreground-muted">
              <FiLock className="mb-3 h-8 w-8 text-foreground-subtle" />
              <p className="text-[16px]">Waiting for the admin to start FINER Check.</p>
              <p className="mt-1 text-[13px] text-foreground-subtle">Students can scan the QR now — {view.stats.joined} joined.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-[1fr_310px] items-start gap-5">
                <p className="font-serif text-[18px] leading-snug">“{item.question}”</p>
                <StatTrio {...stats} size="sm" />
              </div>

              <div className="mt-3 grid grid-cols-[138px_1fr_168px_64px] items-center gap-x-4 border-b border-border pb-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground-subtle">
                <span>Criteria</span>
                <span>{revealed ? 'Class answers · why' : 'Class answers'}</span>
                <span className="flex gap-2.5">
                  {(['yes', 'no', 'unsure'] as const).map((c) => (
                    <span key={c} className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full" style={{ background: CHOICE_COLORS[c] }} />
                      {c}
                    </span>
                  ))}
                </span>
                <span className="text-right">{revealed ? 'Expected' : ''}</span>
              </div>

              <div className="min-h-0 flex-1">
                {FINER_KEYS.map((k) => (
                  <Row key={k} k={k} item={item} revealed={revealed} />
                ))}
              </div>

              <AnimatePresence>
                {revealed && (
                  <motion.p
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-1.5 line-clamp-2 rounded-xl bg-highlight/10 px-3 py-1.5 text-[12.5px] leading-snug text-foreground"
                  >
                    <strong>Verdict: </strong>
                    {item.reveal!.verdict}
                  </motion.p>
                )}
              </AnimatePresence>

              <div className="mt-2.5 flex items-center justify-between gap-3">
                <p className="text-[11.5px] text-foreground-subtle">
                  {revealed ? '* Depends on the exact research plan.' : 'Results update live as students submit.'}
                  {!live.canControl && <span className="ml-1 text-highlight">· Log in as admin here to control</span>}
                  {error && <span className="ml-1 font-semibold text-danger">· {error}</span>}
                </p>
                <div className="flex gap-2">
                  {!revealed ? (
                    <SmallButton
                      primary
                      icon={<FiEye />}
                      busy={busy === 'reveal'}
                      disabled={!live.canControl}
                      onClick={() => void run('reveal', () => activityAdmin(slug, 'reveal', { itemId: item.id }))}
                    >
                      Reveal answer
                    </SmallButton>
                  ) : (
                    <SmallButton
                      icon={<FiX />}
                      disabled={!live.canControl}
                      onClick={() => void run('hide', () => activityAdmin(slug, 'reveal', { itemId: item.id, revealed: false }))}
                    >
                      Hide answer
                    </SmallButton>
                  )}
                  {isCurrent && (
                    <SmallButton
                      primary={revealed}
                      icon={isLast ? <FiCheck /> : <FiChevronRight />}
                      busy={busy === 'next'}
                      disabled={!live.canControl}
                      onClick={() => {
                        setPicked(null);
                        void run('next', () => activityAdmin(slug, 'next'));
                      }}
                    >
                      {isLast ? 'Finish' : 'Next question'}
                    </SmallButton>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </SlideFrame>
  );
}

function Row({ k, item, revealed }: { k: (typeof FINER_KEYS)[number]; item: FinerItemView; revealed: boolean }) {
  const t = item.tally[k];
  const total = t.yes + t.no + t.unsure;
  const exp = item.reveal?.expected[k];
  return (
    <div className="grid grid-cols-[138px_1fr_168px_64px] items-center gap-x-4 border-b border-border/60 py-[7px] last:border-b-0">
      <span className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent font-serif text-[15px] font-bold text-white">{k}</span>
        <span className="text-[14px] font-semibold">{FINER_WORDS[k]}</span>
      </span>
      <div className="min-w-0">
        <div className="flex h-3 overflow-hidden rounded-full bg-surface-muted">
          {(['yes', 'no', 'unsure'] as const).map((c) => (
            <motion.div
              key={c}
              initial={false}
              animate={{ width: total ? `${(t[c] / total) * 100}%` : '0%' }}
              transition={{ type: 'spring', stiffness: 80, damping: 18 }}
              style={{ background: CHOICE_COLORS[c] }}
            />
          ))}
        </div>
        {revealed && exp && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-1 truncate text-[11.5px] text-foreground-muted"
            title={exp.why}
          >
            {exp.why}
          </motion.p>
        )}
      </div>
      <span className="flex gap-2.5 font-mono text-[13px] font-semibold tabular-nums">
        <span className="w-[42px]" style={{ color: CHOICE_COLORS.yes }}>{t.yes}</span>
        <span className="w-[34px]" style={{ color: CHOICE_COLORS.no }}>{t.no}</span>
        <span style={{ color: CHOICE_COLORS.unsure }}>{t.unsure}</span>
      </span>
      <span className="text-right">
        {revealed && exp && (
          <motion.span
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={cn(
              'inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-bold',
              exp.depends
                            ? 'bg-highlight/10 text-highlight'
                            : exp.pass
                              ? 'bg-accent-soft text-accent'
                              : 'bg-danger/10 text-danger',
            )}
          >
            {exp.depends ? 'Review' : exp.pass ? 'Pass' : 'Fail'}
          </motion.span>
        )}
      </span>
    </div>
  );
}
