// src/components/fc-batch01/slides/layouts/class-03/SpeedC3.tsx
'use client';

// Activity 01 · Design Match — a timed speed round with points and a
// live leaderboard. The presenter drives it from the slide:
// Start → (timer) → Show answer → Leaderboard → Next … → podium.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAward, FiBarChart2, FiCheckCircle, FiChevronRight, FiPlay, FiUsers } from 'react-icons/fi';
import { QRCodeSVG } from 'qrcode.react';
import type { C3SpeedSlide } from '@/data/fc-batch01/class-03/slide-types';
import type { LeaderRow } from '@/data/fc-batch01/live/activity-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useSecondsLeft } from '@/lib/fc-batch01/useIcebreaker';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { cn } from '@/lib/utils';

export const TILE = [
  { color: '#e21b3c', shape: 'triangle' },
  { color: '#1368ce', shape: 'diamond' },
  { color: '#d89e00', shape: 'circle' },
  { color: '#26890c', shape: 'square' },
] as const;

export function Shape({ i, size = 22 }: { i: number; size?: number }) {
  const s = TILE[i % 4].shape;
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden>
      {s === 'triangle' && <path d="M10 2 L19 18 L1 18 Z" fill="white" />}
      {s === 'diamond' && <path d="M10 1 L19 10 L10 19 L1 10 Z" fill="white" />}
      {s === 'circle' && <circle cx="10" cy="10" r="8.5" fill="white" />}
      {s === 'square' && <rect x="2" y="2" width="16" height="16" fill="white" />}
    </svg>
  );
}

export function C3Speed({ slide }: { slide: C3SpeedSlide }) {
  const { isPrint, view, mode, offsetMs, canControl, joinUrl } = useSlideLive(slide.live);
  const { busy, error, run } = usePresenterAction();
  const [qrOpen, setQrOpen] = useState(false);
  const [board, setBoard] = useState(false);
  const sp = view?.speed;
  const cur = sp && sp.current >= 0 ? sp.items[sp.current] : undefined;
  const secs = useSecondsLeft(view?.windowEndsAt, offsetMs, view?.status === 'live');
  const timeUp = view?.status === 'live' && !secs;
  const revealed = cur?.answer !== undefined;
  const slug = slide.live?.slug ?? '';
  const isLast = sp ? sp.current >= sp.items.length - 1 : false;

  const header = (
    <ActivityHeader
      activity={slide.activity}
      title={slide.title}
      instruction={slide.instruction}
      minutes={slide.minutes}
      status={slide.live && !isPrint ? <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} /> : undefined}
      aside={slide.live ? <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} label="Scan · pick a nickname" /> : undefined}
    />
  );

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay key="qr" onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="Pick a nickname and wait for question 1" />
            </StageOverlay>
          )}
          {board && sp && (
            <StageOverlay key="lb" onClose={() => setBoard(false)}>
              <Leaderboard rows={sp.leaderboard} title={`Leaderboard after question ${sp.current + 1}`} />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      {/* ---------- offline / print: the question list ---------- */}
      {(!view || !sp) && (
        <>
          {header}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {slide.items.map((it, i) => (
              <Reveal key={it.text} delay={0.1 + i * 0.05}>
                <div className="flex h-[78px] items-start gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5">
                  <span className="font-mono text-[12px] font-bold text-accent">Q{i + 1}</span>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-[13px] font-semibold leading-snug">{it.text}</p>
                    {isPrint && <p className="mt-0.5 text-[12px] font-bold text-accent">→ {it.options[it.answer]}</p>}
                  </div>
                </div>
              </Reveal>
            ))}
            <div className="flex h-[78px] items-center rounded-xl border border-dashed border-border px-3.5 text-[12.5px] italic text-foreground-subtle">
              {slide.footnote} Live mode needs the server — questions appear here one by one.
            </div>
          </div>
        </>
      )}

      {/* ---------- idle: lobby ---------- */}
      {view && sp && view.status === 'idle' && (
        <>
          {header}
          <div className="mt-5 grid grid-cols-[1fr_360px] gap-5">
            <div className="flex h-[360px] flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-[#333456] to-[#3A5A78] text-white shadow-lg">
              <p className="text-[13px] font-bold uppercase tracking-[0.2em] text-white/70">Lobby</p>
              <motion.p key={sp.players} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="mt-2 font-serif text-[86px] font-semibold leading-none">
                {sp.players}
              </motion.p>
              <p className="mt-1 flex items-center gap-2 text-[16px] text-white/85">
                <FiUsers /> players joined
              </p>
              <p className="mt-5 text-[14px] text-white/70">{slide.items.length} questions · faster correct answers = more points</p>
              {canControl && (
                <button
                  type="button"
                  onClick={() => run('start', () => activityAdmin(slug, 'start', { durationSec: 20 }))}
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-[15px] font-bold text-[#333456] hover:bg-white/90"
                >
                  <FiPlay /> Start question 1 (20 s)
                </button>
              )}
            </div>
            <div className="flex h-[360px] flex-col items-center justify-center rounded-3xl border border-border bg-surface">
              <div className="rounded-2xl bg-white p-3">{joinUrl && <QRCodeSVG value={joinUrl} size={230} marginSize={0} />}</div>
              <p className="mt-3 font-mono text-[13px] text-foreground-muted">{joinUrl.replace(/^https?:\/\//, '')}</p>
            </div>
          </div>
        </>
      )}

      {/* ---------- live question ---------- */}
      {view && sp && view.status === 'live' && cur && (
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-[#333456] px-3 py-1 text-[12px] font-bold uppercase tracking-[0.16em] text-white">
              Question {sp.current + 1} / {sp.items.length}
            </span>
            <span className="text-[13px] text-foreground-subtle">
              <b className="font-mono text-foreground">{cur.answered}</b> of {sp.players} answered
            </span>
            <div className="ml-auto">
              <TimerRing secs={secs ?? 0} total={view.durationSec} />
            </div>
          </div>
          <motion.p key={cur.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-2xl border border-border bg-surface px-6 py-5 text-center font-serif text-[28px] leading-snug shadow-sm">
            {cur.text}
          </motion.p>
          <div className="mt-4 grid flex-1 grid-cols-2 gap-3">
            {cur.options.map((o, i) => {
              const right = revealed && cur.answer === i;
              const dim = revealed && !right;
              const pct = cur.percents[String(i)] ?? 0;
              return (
                <motion.div
                  key={o}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: dim ? 0.35 : 1, scale: right ? 1.02 : 1 }}
                  transition={{ delay: revealed ? 0 : 0.1 + i * 0.07 }}
                  className="relative flex items-center gap-3 overflow-hidden rounded-2xl px-5 text-white shadow-md"
                  style={{ background: TILE[i].color }}
                >
                  {(timeUp || revealed) && (
                    <motion.span className="absolute inset-y-0 left-0 bg-black/15" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 60, damping: 18 }} />
                  )}
                  <span className="relative">
                    <Shape i={i} size={26} />
                  </span>
                  <span className="relative flex-1 text-[20px] font-bold leading-tight">{o}</span>
                  {(timeUp || revealed) && <span className="relative font-mono text-[18px] font-bold">{pct}%</span>}
                  {right && <FiCheckCircle className="relative h-7 w-7" />}
                </motion.div>
              );
            })}
          </div>
          <div className="mt-3 flex min-h-[40px] items-center justify-between gap-4">
            <AnimatePresence>
              {revealed ? (
                <motion.p initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="text-[15px] text-foreground-muted">
                  <b className="text-accent">Why: </b>
                  {cur.why}
                </motion.p>
              ) : (
                <span className="text-[13px] text-foreground-subtle">{timeUp ? 'Time’s up — show the answer.' : 'Answer on your phone!'}</span>
              )}
            </AnimatePresence>
            {canControl ? (
              <div className="flex shrink-0 gap-2">
                {!revealed && (
                  <SmallButton primary busy={busy === 'rev'} onClick={() => run('rev', () => activityAdmin(slug, 'reveal', { itemId: cur.id, revealed: true }))} icon={<FiCheckCircle />}>
                    Show answer
                  </SmallButton>
                )}
                {revealed && (
                  <SmallButton onClick={() => setBoard(true)} icon={<FiBarChart2 />}>
                    Leaderboard
                  </SmallButton>
                )}
                {revealed && (
                  <SmallButton primary busy={busy === 'next'} onClick={() => run('next', () => activityAdmin(slug, 'next'))} icon={<FiChevronRight />}>
                    {isLast ? 'Finish · podium' : 'Next question'}
                  </SmallButton>
                )}
              </div>
            ) : (
              <span className="text-[12px] text-highlight">Log in as admin here to control</span>
            )}
          </div>
          {error && <p className="text-[12px] font-semibold text-danger">{error}</p>}
        </div>
      )}

      {/* ---------- ended: podium ---------- */}
      {view && sp && view.status === 'ended' && <Podium rows={sp.leaderboard} />}
    </SlideFrame>
  );
}

function TimerRing({ secs, total }: { secs: number; total: number }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const frac = total ? Math.max(0, Math.min(1, secs / total)) : 0;
  return (
    <div className="relative h-[60px] w-[60px]">
      <svg viewBox="0 0 60 60" className="h-full w-full -rotate-90">
        <circle cx="30" cy="30" r={r} stroke="rgb(var(--border))" strokeWidth="6" fill="none" />
        <motion.circle cx="30" cy="30" r={r} stroke={secs <= 5 ? '#e21b3c' : '#3A5A78'} strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray={c} animate={{ strokeDashoffset: c * (1 - frac) }} transition={{ duration: 0.4 }} />
      </svg>
      <span className={cn('absolute inset-0 flex items-center justify-center font-mono text-[20px] font-bold', secs <= 5 && 'text-[#e21b3c]')}>{secs}</span>
    </div>
  );
}

export function Leaderboard({ rows, title }: { rows: LeaderRow[]; title: string }) {
  const top = rows.slice(0, 6);
  const max = Math.max(1, ...top.map((r) => r.score));
  return (
    <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className="w-[760px] rounded-3xl bg-surface p-7 shadow-2xl" onClick={(e) => e.stopPropagation()}>
      <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-accent">
        <FiAward /> {title}
      </p>
      {top.length === 0 ? (
        <p className="mt-6 text-center text-foreground-subtle">No points yet.</p>
      ) : (
        <ol className="mt-4 space-y-2">
          {top.map((r, i) => (
            <motion.li key={`${r.name}-${r.rank}`} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="flex items-center gap-3">
              <span className="w-7 font-mono text-[16px] font-bold text-foreground-subtle">{r.rank}</span>
              <div className="relative h-11 flex-1 overflow-hidden rounded-xl bg-surface-muted">
                <motion.div className="absolute inset-y-0 left-0 rounded-xl" style={{ background: TILE[i % 4].color }} initial={{ width: 0 }} animate={{ width: `${Math.max(30, (r.score / max) * 100)}%` }} transition={{ delay: 0.2 + i * 0.08, type: 'spring', stiffness: 60 }} />
                <span className="relative flex h-full items-center px-4 text-[16px] font-bold text-white mix-blend-normal drop-shadow">{r.name}</span>
              </div>
              <span className="w-16 text-right font-mono text-[17px] font-bold">{r.score}</span>
            </motion.li>
          ))}
        </ol>
      )}
    </motion.div>
  );
}

function Podium({ rows }: { rows: LeaderRow[] }) {
  const order = [1, 0, 2];
  const h = [150, 200, 110];
  return (
    <div className="flex h-full flex-col items-center">
      <p className="text-[13px] font-bold uppercase tracking-[0.2em] text-accent">Design Match · final podium</p>
      <h2 className="mt-1 font-serif text-[40px]">Top research designers 🏆</h2>
      <div className="mt-6 flex items-end gap-5">
        {order.map((idx, k) => {
          const r = rows[idx];
          return (
            <motion.div key={idx} initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 + (2 - k) * 0.35, type: 'spring', stiffness: 120 }} className="flex w-[220px] flex-col items-center">
              <p className="truncate text-[20px] font-bold">{r?.name ?? '—'}</p>
              <p className="font-mono text-[15px] text-foreground-subtle">{r?.score ?? 0} pts</p>
              <div className="mt-2 flex w-full items-start justify-center rounded-t-2xl pt-3 text-[44px] font-bold text-white shadow-md" style={{ height: h[k], background: ['#C99589', '#3A5A78', '#333456'][k] }}>
                {idx + 1}
              </div>
            </motion.div>
          );
        })}
      </div>
      {rows.length > 3 && (
        <p className="mt-4 text-[14px] text-foreground-muted">
          {rows
            .slice(3, 8)
            .map((r) => `${r.rank}. ${r.name} (${r.score})`)
            .join(' · ')}
        </p>
      )}
    </div>
  );
}
