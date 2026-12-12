// src/components/fc-batch01/slides/layouts/activities/Activity1Slide.tsx
'use client';

// Activity 1 — Search or Research?
// Students answer all six on their phones; each card shows the live
// poll above "Click to reveal". Revealing (presenter, admin token)
// is stored on the server so phones show the correct answer too.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiEye, FiRefreshCw, FiSearch, FiZap } from 'react-icons/fi';
import type { ActivitySortSlide } from '@/data/fc-batch01/types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useSlideLive } from './useSlideLive';
import { cn } from '@/lib/utils';

const itemId = (i: number) => `q${i + 1}`;

export function ActivitySort({ slide }: { slide: ActivitySortSlide }) {
  const { isPrint, view, mode, offsetMs, canControl, joinUrl } = useSlideLive(slide.live);
  const { busy, error, run } = usePresenterAction();
  const [local, setLocal] = useState<boolean[]>(() => slide.items.map(() => false));
  const [qrOpen, setQrOpen] = useState(false);

  const serverDriven = mode !== 'offline' && canControl;
  const isOpen = (i: number) =>
    isPrint || (view?.revealed.includes(itemId(i)) ?? false) || local[i];
  const revealedCount = slide.items.filter((_, i) => isOpen(i)).length;

  const reveal = (i: number, show: boolean) => {
    if (serverDriven && slide.live) {
      void run(`r${i}`, () => activityAdmin(slide.live!.slug, 'reveal', { itemId: itemId(i), revealed: show }));
    }
    setLocal((p) => p.map((v, idx) => (idx === i ? show : v)));
  };
  const revealAll = (show: boolean) => {
    if (serverDriven && slide.live) {
      void run('all', () => activityAdmin(slide.live!.slug, 'reveal', { all: true, revealed: show }));
    }
    setLocal(slide.items.map(() => show));
  };

  const options = view?.quiz?.options ?? [
    { id: 'search', label: 'Search' },
    { id: 'research', label: 'Research' },
  ];

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-11"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} />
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
        status={
          slide.live && !isPrint ? (
            <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} />
          ) : undefined
        }
        aside={slide.live ? <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} /> : undefined}
      />

      <div className="mt-4 grid grid-cols-3 gap-3.5">
        {slide.items.map((it, i) => {
          const open = isOpen(i);
          const isResearch = it.answer === 'research';
          const live = view?.quiz?.items[i];
          return (
            <Reveal key={it.text} delay={0.15 + i * 0.07} from="scale">
              <button
                type="button"
                onClick={() => reveal(i, !open)}
                disabled={isPrint}
                aria-pressed={open}
                className={cn(
                  'relative flex h-[170px] w-full flex-col overflow-hidden rounded-2xl border p-4 text-left shadow-sm transition-all duration-300',
                  open
                    ? isResearch
                      ? 'border-accent! bg-accent-soft'
                      : 'border-highlight/50! bg-highlight/[0.07]'
                    : 'border-border bg-surface hover:-translate-y-0.5 hover:border-accent/50! hover:shadow-md',
                )}
              >
                <span className="font-mono text-[12px] text-foreground-subtle">Q{i + 1}</span>
                <p className="mt-1 text-[15px] font-semibold leading-snug text-foreground">{it.text}</p>

                <div className="mt-auto">
                  <AnimatePresence mode="wait" initial={false}>
                    {open ? (
                      <motion.div
                        key="answer"
                        initial={isPrint ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold uppercase tracking-wider',
                            isResearch ? 'bg-accent text-white' : 'bg-highlight text-white',
                          )}
                        >
                          {isResearch ? <FiZap className="h-3 w-3" /> : <FiSearch className="h-3 w-3" />}
                          {isResearch ? 'Research' : 'Search'}
                          {live?.hasResponses && (
                            <span className="ml-1 font-mono normal-case opacity-90">
                              · {live.percents[it.answer] ?? 0}% got it
                            </span>
                          )}
                        </span>
                        <p className="mt-1.5 text-[12.5px] leading-snug text-foreground-muted">{it.why}</p>
                      </motion.div>
                    ) : (
                      <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        {live && <MiniPoll options={options} percents={live.percents} has={live.hasResponses} />}
                        <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-foreground-subtle">
                          <FiEye className="h-3.5 w-3.5" /> Click to reveal
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </button>
            </Reveal>
          );
        })}
      </div>

      {!isPrint && (
        <div className="mt-3 flex items-center justify-between">
          <p className="text-[13px] text-foreground-subtle">
            Revealed <span className="font-mono font-semibold text-foreground">{revealedCount}</span> / {slide.items.length}
            {view && (
              <>
                {' · '}
                <span className="font-mono font-semibold text-foreground">{view.stats.submitted}</span> submitted
              </>
            )}
            {mode !== 'offline' && !canControl && (
              <span className="ml-2 text-highlight">· log in as admin here to reveal on phones</span>
            )}
            {error && <span className="ml-2 font-semibold text-danger">· {error}</span>}
          </p>
          <div className="flex gap-2">
            <SmallButton onClick={() => revealAll(true)} icon={<FiEye />} busy={busy === 'all'}>
              Reveal all
            </SmallButton>
            <SmallButton onClick={() => revealAll(false)} icon={<FiRefreshCw />}>
              Reset
            </SmallButton>
          </div>
        </div>
      )}
    </SlideFrame>
  );
}

function MiniPoll({
  options,
  percents,
  has,
}: {
  options: { id: string; label: string }[];
  percents: Record<string, number>;
  has: boolean;
}) {
  if (!has) {
    return <p className="text-[12px] italic text-foreground-subtle">Waiting for answers…</p>;
  }
  return (
    <div className="space-y-1">
      {options.map((o) => {
        const pct = percents[o.id] ?? 0;
        const color = o.id === 'research' ? 'rgb(var(--accent))' : 'rgb(var(--highlight))';
        return (
          <div key={o.id} className="flex items-center gap-2">
            <span className="w-[62px] text-[11.5px] font-semibold text-foreground-muted">{o.label}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
              <motion.div
                className="h-full rounded-full"
                style={{ background: color }}
                initial={false}
                animate={{ width: `${pct}%` }}
                transition={{ type: 'spring', stiffness: 80, damping: 18 }}
              />
            </div>
            <span className="w-9 text-right font-mono text-[11.5px] font-semibold tabular-nums" style={{ color }}>
              {pct}%
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function SmallButton({
  children,
  onClick,
  icon,
  primary,
  busy,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  icon?: React.ReactNode;
  primary?: boolean;
  busy?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:h-3.5 [&_svg]:w-3.5',
        primary
          ? 'bg-accent text-white hover:bg-accent-hover'
          : 'border border-border bg-surface text-foreground-muted hover:border-accent! hover:text-accent',
      )}
    >
      {busy ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : icon}
      {children}
    </button>
  );
}
