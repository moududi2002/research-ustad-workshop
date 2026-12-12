// src/components/fc-batch01/slides/layouts/class-03/FlawC3.tsx
'use client';

// Activity 02 · Fix the Questionnaire — students tap the flawed questions on
// their phones; the slide shows a live heat map over the questionnaire and
// the presenter reveals each verdict.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertTriangle, FiCheckCircle, FiEye, FiRefreshCw } from 'react-icons/fi';
import type { C3FlawSlide } from '@/data/fc-batch01/class-03/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { cn } from '@/lib/utils';

const lineId = (i: number) => `l${i + 1}`;

export function C3Flaw({ slide }: { slide: C3FlawSlide }) {
  const { isPrint, view, mode, offsetMs, canControl, joinUrl } = useSlideLive(slide.live);
  const { busy, error, run } = usePresenterAction();
  const [qrOpen, setQrOpen] = useState(false);
  const [local, setLocal] = useState<boolean[]>(() => slide.lines.map(() => false));
  const [focus, setFocus] = useState<number | null>(null);
  const serverDriven = mode !== 'offline' && canControl;
  const isOpen = (i: number) => isPrint || (view?.revealed.includes(lineId(i)) ?? false) || local[i];
  const spot = view?.spot;

  const reveal = (i: number, show: boolean) => {
    if (serverDriven && slide.live) void run(`r${i}`, () => activityAdmin(slide.live!.slug, 'reveal', { itemId: lineId(i), revealed: show }));
    setLocal((p) => p.map((v, k) => (k === i ? show : v)));
  };
  const revealAll = (show: boolean) => {
    if (serverDriven && slide.live) void run('all', () => activityAdmin(slide.live!.slug, 'reveal', { all: true, revealed: show }));
    setLocal(slide.lines.map(() => show));
  };

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="Tap every flawed question, then submit" />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      <ActivityHeader
        activity={slide.activity}
        title={slide.title}
        instruction={slide.instruction}
        minutes={slide.minutes}
        status={slide.live && !isPrint ? <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} /> : undefined}
        aside={slide.live ? <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} /> : undefined}
      />

      <div className="mt-3 grid grid-cols-[1fr_250px] gap-4">
        <Reveal delay={0.1}>
          <div className="relative rounded-2xl border border-border bg-[#fffdf8] px-5 py-3 shadow-md dark:bg-surface">
            <div className="mb-1.5 flex items-center justify-between border-b border-dashed border-border pb-1.5">
              <p className="font-serif text-[15px] font-semibold">Student Smartphone Use — Draft Questionnaire</p>
              <p className="text-[11px] text-foreground-subtle">heat = % of class who flagged it</p>
            </div>
            <ol className="space-y-1">
              {slide.lines.map((l, i) => {
                const pct = spot?.lines[i]?.flagged ?? 0;
                const open = isOpen(i);
                const bad = l.flaw !== null;
                return (
                  <li key={l.text}>
                    <button
                      type="button"
                      disabled={isPrint}
                      onClick={() => {
                        setFocus(open ? null : i);
                        reveal(i, !open);
                      }}
                      className={cn('relative flex min-h-[42px] w-full items-center gap-3 overflow-hidden rounded-lg px-3 py-1.5 text-left transition-colors', open && (bad ? 'ring-2 ring-danger/50' : 'ring-2 ring-accent/50'))}
                    >
                      <motion.span className="absolute inset-y-0 left-0 bg-danger/20" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 60, damping: 18 }} />
                      <span className="relative font-mono text-[12px] font-bold text-foreground-subtle">Q{i + 1}</span>
                      <span className="relative flex-1 text-[14px] leading-snug">{l.text}</span>
                      {spot && spot.submissions > 0 && <span className="relative font-mono text-[12.5px] font-bold text-danger">{pct}%</span>}
                      <AnimatePresence>
                        {open && (
                          <motion.span
                            initial={{ scale: 0, rotate: -12 }}
                            animate={{ scale: 1, rotate: -4 }}
                            className={cn('relative shrink-0 rounded-md border-2 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider', bad ? 'border-danger text-danger' : 'border-accent text-accent')}
                          >
                            {bad ? l.flaw : 'OK'}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </Reveal>
        <div className="space-y-2">
          <Reveal delay={0.2} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">Look for these flaws</p>
              <ul className="mt-1.5 space-y-1">
                {slide.flawTypes.map((f) => (
                  <li key={f.name} className="flex items-start gap-2 text-[12.5px] leading-snug">
                    <FiAlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
                    <span>
                      <b>{f.name}</b> — {f.hint}
                    </span>
                  </li>
                ))}
                <li className="flex items-start gap-2 text-[13px]">
                  <FiCheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                  <span>
                    <b>Some questions are fine!</b>
                  </span>
                </li>
              </ul>
            </div>
          </Reveal>
          <AnimatePresence mode="wait">
            {focus !== null && !isPrint && (
              <motion.div
                key={focus}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn('rounded-2xl border-2 p-3.5', slide.lines[focus].flaw ? 'border-danger/50! bg-danger/[0.05]' : 'border-accent/50! bg-accent-soft/50')}
              >
                <p className={cn('text-[11.5px] font-bold uppercase tracking-[0.14em]', slide.lines[focus].flaw ? 'text-danger' : 'text-accent')}>
                  Q{focus + 1} · {slide.lines[focus].flaw ?? 'Looks fine'}
                </p>
                <p className="mt-1 text-[13.5px] leading-snug">{slide.lines[focus].why}</p>
              </motion.div>
            )}
          </AnimatePresence>
          {spot && (
            <Reveal delay={0.3} from="right">
              <div className="rounded-2xl bg-[#333456] p-2.5 text-center text-white">
                <motion.p key={spot.submissions} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="font-serif text-[32px] font-semibold leading-none">
                  {spot.submissions}
                </motion.p>
                <p className="text-[12px] uppercase tracking-[0.16em] text-white/70">questionnaires checked</p>
              </div>
            </Reveal>
          )}
          {!isPrint && (
            <div className="flex flex-wrap gap-2">
              <SmallButton onClick={() => revealAll(true)} icon={<FiEye />} busy={busy === 'all'}>
                Reveal all
              </SmallButton>
              <SmallButton onClick={() => revealAll(false)} icon={<FiRefreshCw />}>
                Hide all
              </SmallButton>
              {mode !== 'offline' && !canControl && <p className="text-[11.5px] text-highlight">Log in as admin here to reveal on phones</p>}
              {error && <p className="text-[11.5px] font-semibold text-danger">{error}</p>}
            </div>
          )}
          <p className="text-[11px] italic text-foreground-subtle">{slide.footnote}</p>
        </div>
      </div>
    </SlideFrame>
  );
}
