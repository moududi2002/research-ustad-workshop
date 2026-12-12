// src/components/fc-batch01/slides/layouts/class-04/ClassifierC4.tsx
'use client';

// Activity 01 · You Are the Model — every phone labels the same links as
// Phishing / Legitimate. Revealing a link adds it to the class-wide
// confusion matrix, so the metrics on the right are computed from the
// students' own predictions.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiEye, FiRefreshCw, FiUsers } from 'react-icons/fi';
import type { C4ClassifierSlide } from '@/data/fc-batch01/class-04/slide-types';
import { classifierData } from '@/data/fc-batch01/class-04/live-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { ConfusionMatrix, MetricBars } from './ExperimentC4';
import { C4 } from './C4Icons';
import { cn } from '@/lib/utils';

const itemId = (i: number) => `u${i + 1}`;

export function C4Classifier({ slide }: { slide: C4ClassifierSlide }) {
  const { isPrint, view, mode, offsetMs, canControl, joinUrl } = useSlideLive(slide.live);
  const { busy, error, run } = usePresenterAction();
  const [qrOpen, setQrOpen] = useState(false);
  const [local, setLocal] = useState<boolean[]>(() => slide.items.map(() => false));
  const [focus, setFocus] = useState<number | null>(null);
  const d = classifierData(view);
  const serverDriven = mode !== 'offline' && canControl;
  const isOpen = (i: number) => isPrint || Boolean(d?.items[i]?.truth) || local[i];

  const reveal = (i: number, show: boolean) => {
    if (serverDriven && slide.live) void run(`r${i}`, () => activityAdmin(slide.live!.slug, 'reveal', { itemId: itemId(i), revealed: show }));
    setLocal((p) => p.map((v, k) => (k === i ? show : v)));
  };
  const revealAll = (show: boolean) => {
    if (serverDriven && slide.live) void run('all', () => activityAdmin(slide.live!.slug, 'reveal', { all: true, revealed: show }));
    setLocal(slide.items.map(() => show));
    if (!show) setFocus(null);
  };

  const matrix = d?.matrix ?? { tp: 0, fp: 0, fn: 0, tn: 0 };
  const focusItem = focus !== null ? slide.items[focus] : null;

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="Label all 8 links, then submit" />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      <ActivityHeader
        activity={slide.activity}
        of={2}
        title={slide.title}
        instruction={slide.instruction}
        minutes={slide.minutes}
        status={slide.live && !isPrint ? <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} /> : undefined}
        aside={slide.live ? <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} /> : undefined}
      />

      <div className="mt-3 grid grid-cols-[1fr_392px] gap-4">
        <Reveal delay={0.1}>
          <div className="rounded-2xl border border-border bg-surface px-3 py-2.5 shadow-sm">
            <div className="mb-1 flex items-center justify-between px-1 text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
              <span>Link</span>
              <span>bar = % of class who said “{slide.positive}”</span>
            </div>
            <ol className="space-y-1">
              {slide.items.map((it, i) => {
                const pct = d?.items[i]?.positivePct ?? 0;
                const open = isOpen(i);
                const phish = it.truth === 'phish';
                return (
                  <li key={it.text}>
                    <button
                      type="button"
                      disabled={isPrint}
                      onClick={() => {
                        setFocus(open ? null : i);
                        reveal(i, !open);
                      }}
                      className={cn(
                        'relative flex h-[41px] w-full items-center gap-3 overflow-hidden rounded-lg px-3 text-left',
                        open && (phish ? 'ring-2 ring-[#B0574A]/50' : 'ring-2 ring-[#2F7D62]/50'),
                      )}
                    >
                      <motion.span className="absolute inset-y-0 left-0 bg-[#B0574A]/15" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 60, damping: 18 }} />
                      <span className="relative font-mono text-[12px] font-bold text-foreground-subtle">{i + 1}</span>
                      <span className="relative flex-1 truncate font-mono text-[14px]">{it.text}</span>
                      {d && d.submissions > 0 && <span className="relative font-mono text-[12.5px] font-bold text-[#B0574A]">{pct}%</span>}
                      <AnimatePresence>
                        {open && (
                          <motion.span
                            initial={{ scale: 0, rotate: -12 }}
                            animate={{ scale: 1, rotate: -4 }}
                            className={cn(
                              'relative w-[92px] shrink-0 rounded-md border-2 py-0.5 text-center text-[11px] font-black uppercase tracking-wider',
                              phish ? 'border-[#B0574A] text-[#B0574A]' : 'border-[#2F7D62] text-[#2F7D62]',
                            )}
                          >
                            {phish ? slide.positive : 'Legit'}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="mt-1.5 h-[46px] px-1">
              <AnimatePresence mode="wait">
                {focusItem && !isPrint ? (
                  <motion.p key={focus} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-[13px] leading-snug">
                    <b style={{ color: focusItem.truth === 'phish' ? C4.bad : C4.good }}>Link {(focus ?? 0) + 1} · {focusItem.truth === 'phish' ? slide.positive : 'Legitimate'}:</b> {focusItem.cue}
                  </motion.p>
                ) : (
                  <p className="text-[11.5px] italic text-foreground-subtle">{slide.footnote}</p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Reveal>

        <div className="flex flex-col gap-2.5">
          <Reveal delay={0.2} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-accent">The class as one classifier</p>
                <span className="font-mono text-[12px] text-foreground-subtle">
                  <FiUsers className="mr-1 inline h-3 w-3" />
                  {d?.submissions ?? 0} · {d?.revealedCount ?? 0}/8 shown
                </span>
              </div>
              <div className="mt-2 flex justify-center">
                <ConfusionMatrix m={matrix} positive={slide.positive} negative="Legit" cell={92} />
              </div>
              <div className="mt-3">
                <MetricBars m={matrix} compact />
              </div>
              <p className="mt-2 text-[11px] text-foreground-subtle">Positive class = {slide.positive}. Counts every student × every revealed link.</p>
            </div>
          </Reveal>
          {!isPrint && (
            <div className="flex flex-wrap items-center gap-2">
              <SmallButton onClick={() => revealAll(true)} icon={<FiEye />} busy={busy === 'all'}>
                Reveal all
              </SmallButton>
              <SmallButton onClick={() => revealAll(false)} icon={<FiRefreshCw />}>
                Hide all
              </SmallButton>
              {mode !== 'offline' && !canControl && <span className="text-[11px] text-highlight">Log in as admin to reveal on phones</span>}
              {error && <span className="text-[11px] font-semibold text-danger">{error}</span>}
            </div>
          )}
        </div>
      </div>
    </SlideFrame>
  );
}
