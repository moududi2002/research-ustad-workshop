// src/components/fc-batch01/slides/layouts/class-05/CitationsC5.tsx
'use client';

// Activity 02 · Citation Detective — reuses the generic human-classifier
// kind. Every phone marks 8 AI-suggested references “Verified” or “Don’t
// cite”. Revealing a reference adds it to the class confusion matrix
// (positive class = “Don’t cite”).

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiEye, FiRefreshCw, FiSearch, FiUsers } from 'react-icons/fi';
import type { C5CitationsSlide } from '@/data/fc-batch01/class-05/slide-types';
import { classifierData } from '@/data/fc-batch01/class-04/live-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { ConfusionMatrix, MetricBars } from '../class-04/ExperimentC4';
import { C5, CardLabel } from './C5Kit';
import { cn } from '@/lib/utils';

const itemId = (i: number) => `c${i + 1}`;

export function C5Citations({ slide }: { slide: C5CitationsSlide }) {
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
              <QrBig url={joinUrl} note="Check all 8 references, then submit" />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      <ActivityHeader
        activity={slide.activity}
        of={3}
        title={slide.title}
        instruction={slide.instruction}
        minutes={slide.minutes}
        status={slide.live && !isPrint ? <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} /> : undefined}
        aside={slide.live ? <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} /> : undefined}
      />

      <div className="mt-3 grid grid-cols-[1fr_356px] gap-4">
        <Reveal delay={0.1}>
          <div className="rounded-2xl border border-border bg-surface px-3 py-2.5 shadow-sm">
            <div className="mb-1 flex h-[30px] items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">References · bar = % “{slide.positive}”</span>
              {!isPrint && (
                <span className="flex shrink-0 items-center gap-1.5">
                  {mode !== 'offline' && !canControl && <span className="text-[11px] text-highlight">Admin login reveals on phones</span>}
                  {error && <span className="text-[11px] font-semibold text-danger">{error}</span>}
                  <SmallButton onClick={() => revealAll(true)} icon={<FiEye />} busy={busy === 'all'}>
                    Reveal all
                  </SmallButton>
                  <SmallButton onClick={() => revealAll(false)} icon={<FiRefreshCw />}>
                    Hide
                  </SmallButton>
                </span>
              )}
            </div>
            <ol className="space-y-1">
              {slide.items.map((it, i) => {
                const pct = d?.items[i]?.positivePct ?? 0;
                const open = isOpen(i);
                const bad = it.truth === 'problem';
                return (
                  <li key={it.text}>
                    <button
                      type="button"
                      disabled={isPrint}
                      onClick={() => {
                        setFocus(open ? null : i);
                        reveal(i, !open);
                      }}
                      className={cn('relative flex h-[42px] w-full items-center gap-3 overflow-hidden rounded-lg px-3 text-left', open && (bad ? 'ring-2 ring-[#B0574A]/50' : 'ring-2 ring-[#2F7D62]/50'))}
                    >
                      <motion.span className="absolute inset-y-0 left-0 bg-[#B0574A]/14" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 60, damping: 18 }} />
                      <span className="relative font-mono text-[12px] font-bold text-foreground-subtle">{i + 1}</span>
                      <span className="relative line-clamp-2 flex-1 text-[12px] leading-[1.3]">{it.text}</span>
                      {d && d.submissions > 0 && <span className="relative font-mono text-[12px] font-bold text-[#B0574A]">{pct}%</span>}
                      <AnimatePresence>
                        {open && (
                          <motion.span
                            initial={{ scale: 0, rotate: -12 }}
                            animate={{ scale: 1, rotate: -4 }}
                            className={cn(
                              'relative w-[94px] shrink-0 rounded-md border-2 py-0.5 text-center text-[10.5px] font-black uppercase tracking-wider',
                              bad ? 'border-[#B0574A] text-[#B0574A]' : 'border-[#2F7D62] text-[#2F7D62]',
                            )}
                          >
                            {bad ? slide.positive : slide.negative}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="mt-1.5 h-[40px] px-1">
              <AnimatePresence mode="wait">
                {focusItem && !isPrint ? (
                  <motion.p key={focus} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-[13px] leading-snug">
                    <b style={{ color: focusItem.truth === 'problem' ? C5.bad : C5.good }}>
                      #{(focus ?? 0) + 1} · {focusItem.truth === 'problem' ? slide.positive : slide.negative}:
                    </b>{' '}
                    {focusItem.cue}
                  </motion.p>
                ) : (
                  <p className="text-[11.5px] italic leading-snug text-foreground-subtle">{slide.footnote}</p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Reveal>

        <div className="flex flex-col gap-2.5">
          <Reveal delay={0.15} from="right">
            <div className="rounded-2xl px-3.5 py-2.5 text-white shadow-sm" style={{ background: C5.primary }}>
              <p className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.16em] text-white/70">
                <FiSearch className="h-3.5 w-3.5" /> Three checks
              </p>
              <ol className="mt-1 flex flex-col gap-0.5 text-[12.5px] leading-snug">
                {slide.checks.map((c, i) => (
                  <li key={c}>
                    <span className="mr-1.5 font-mono font-bold text-[#E9C7BE]">{i + 1}</span>
                    {c}
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
          <Reveal delay={0.25} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3 shadow-sm">
              <div className="flex items-center justify-between">
                <CardLabel>Class as a fact-checker</CardLabel>
                <span className="font-mono text-[12px] text-foreground-subtle">
                  <FiUsers className="mr-1 inline h-3 w-3" />
                  {d?.submissions ?? 0} · {d?.revealedCount ?? 0}/8
                </span>
              </div>
              <div className="mt-1.5 flex justify-center">
                <ConfusionMatrix m={matrix} positive="Don’t cite" negative="Verified" cell={70} />
              </div>
              <div className="mt-2">
                <MetricBars m={matrix} compact />
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}
