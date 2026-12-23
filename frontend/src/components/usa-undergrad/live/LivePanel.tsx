// src/components/usa-undergrad/live/LivePanel.tsx
'use client';

// Right-hand column of a live slide: QR code, countdown, how many answered,
// and the buttons to open and stop the answers.

import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { PiArrowsOutSimpleBold, PiPlayFill, PiStopFill } from 'react-icons/pi';
import { useSlideLive } from '@/components/fc-batch01/slides/layouts/activities/useSlideLive';
import { useDeckMode } from '@/components/fc-batch01/slides/primitives/DeckMode';
import { LiveStatusPill, QrBig, StageOverlay } from '@/components/fc-batch01/live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import type { UsaActivity } from '@/data/usa-undergrad/activities';
import { In } from '../kit';

export function useUsaLive(live: UsaActivity) {
  const base = useSlideLive(live);
  const { isAdmin } = useDeckMode();
  const [qr, setQr] = useState(false);
  const { busy, error, run } = usePresenterAction();
  // Switched off in Classroom Management: the slide works without phones.
  const off = base.mode !== 'offline' && base.view?.settings?.enabled === false;
  const mode = off ? ('offline' as const) : base.mode;
  return {
    ...base,
    mode,
    off,
    view: off ? null : base.view,
    canControl: base.canControl && !off,
    canStop: base.canControl && !off && Boolean(isAdmin || base.view?.settings?.teacherControl),
    qr,
    setQr,
    busy,
    error,
    run,
  };
}
export type UsaLive = ReturnType<typeof useUsaLive>;

export function LivePanel({ live, slug, hint = 'Scan to answer' }: { live: UsaLive; slug: string; hint?: string }) {
  const { view, mode, canControl, canStop, joinUrl, busy, error, run, off } = live;
  if (live.isPrint) return null;
  const open = mode === 'live' && Boolean(view?.accepting);
  const btn = 'flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full text-[19px] font-bold disabled:opacity-50';

  if (mode === 'offline') {
    return (
      <In from="right" delay={0.3} className="absolute right-16 top-[136px] w-[260px] rounded-3xl bg-[var(--u-soft)] p-7">
        <p className="u-display text-[28px] leading-tight">Raise your hand!</p>
        <p className="mt-3 text-[20px] leading-snug text-[var(--u-mute)]">
          {off ? 'Phone answers are off for this slide.' : 'Phone answers are not connected, so we do this one together.'}
        </p>
      </In>
    );
  }

  return (
    <In from="right" delay={0.3} className="absolute right-16 top-[128px] w-[260px]">
      <button type="button" onClick={() => live.setQr(true)} aria-label="Show the QR code larger" className="relative block w-full rounded-3xl bg-white p-5 shadow-[0_18px_44px_-22px_rgba(29,48,72,0.6)]">
        {joinUrl ? <QRCodeSVG value={joinUrl} size={220} marginSize={0} fgColor="#1d3048" /> : <span className="block h-[220px]" />}
        <span className="mt-3 flex items-center justify-center gap-2 text-[20px] font-bold text-[#1d3048]">
          {hint} <PiArrowsOutSimpleBold className="h-5 w-5 text-[#a84a35]" aria-hidden />
        </span>
      </button>

      <div className="mt-5 flex items-center justify-between">
        <p className="text-[19px] text-[var(--u-mute)]">
          <span className="u-display mr-1.5 text-[34px] tabular-nums text-[var(--u-ink)]">{view?.stats.submitted ?? 0}</span>
          of {view?.stats.joined ?? 0} sent
        </p>
        {mode !== 'idle' && <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={live.offsetMs} className="px-3.5! py-1.5! text-[16px]!" />}
      </div>

      {canControl && (
        <div className="mt-4 flex gap-2">
          {!open && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void run('start', () => (mode === 'idle' ? activityAdmin(slug, 'start') : activityAdmin(slug, 'goto', { index: 0 })))}
              className={`${btn} bg-[#ffc145] text-[#1d3048]`}
            >
              <PiPlayFill className="h-5 w-5" aria-hidden /> {mode === 'idle' ? 'Start' : 'Open again'}
            </button>
          )}
          {open && canStop && (
            <button type="button" disabled={busy !== null} onClick={() => void run('close', () => activityAdmin(slug, 'close'))} className={`${btn} bg-[var(--u-ink)] text-[var(--u-bg)]`}>
              <PiStopFill className="h-5 w-5" aria-hidden /> Stop answers
            </button>
          )}
        </div>
      )}
      {!canControl && mode === 'idle' && <p className="mt-3 text-[18px] text-[var(--u-mute)]">Answers open in a moment.</p>}
      {error && <p role="alert" className="mt-2 text-[16px] font-semibold text-[var(--u-rust)]">{error}</p>}
    </In>
  );
}

export function QrOverlay({ live }: { live: UsaLive }) {
  return (
    <AnimatePresence>
      {live.qr && (
        <StageOverlay onClose={() => live.setQr(false)}>
          <QrBig url={live.joinUrl} note="No login needed" />
        </StageOverlay>
      )}
    </AnimatePresence>
  );
}
