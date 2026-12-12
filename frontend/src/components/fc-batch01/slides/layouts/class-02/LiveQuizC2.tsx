// src/components/fc-batch01/slides/layouts/class-02/LiveQuizC2.tsx
'use client';

// Live quiz with any number of options (Activities 01 and 02 of Session 02).
// Phones answer every item at once; each card shows the live poll until the
// presenter reveals it. Reveals are stored on the server so phones see them.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiCheckCircle, FiEye, FiInfo, FiRefreshCw } from 'react-icons/fi';
import type { C2LiveQuizSlide } from '@/data/fc-batch01/class-02/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { LIVE_COLORS } from '../../../live/LiveVisuals';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { cn } from '@/lib/utils';

const itemId = (i: number) => `q${i + 1}`;

export function C2LiveQuiz({ slide }: { slide: C2LiveQuizSlide }) {
  const { isPrint, view, mode, offsetMs, canControl, joinUrl } = useSlideLive(slide.live);
  const { busy, error, run } = usePresenterAction();
  const [local, setLocal] = useState<boolean[]>(() => slide.items.map(() => false));
  const [qrOpen, setQrOpen] = useState(false);

  const colorOf = (id: string) => LIVE_COLORS[Math.max(0, slide.options.findIndex((o) => o.id === id)) % LIVE_COLORS.length];
  const serverDriven = mode !== 'offline' && canControl;
  const isOpen = (i: number) => isPrint || (view?.revealed.includes(itemId(i)) ?? false) || local[i];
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

  const many = slide.options.length > 3;
  const cells = slide.items.length;

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9"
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
        status={slide.live && !isPrint ? <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} /> : undefined}
        aside={slide.live ? <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} /> : undefined}
      />

      {/* option legend */}
      <Reveal delay={0.12}>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {slide.options.map((o) => (
            <span
              key={o.id}
              className={cn('inline-flex items-center gap-1.5 rounded-full border py-1', many ? 'px-2.5 text-[11.5px]' : 'px-3 text-[12.5px]')}
              style={{ borderColor: `${colorOf(o.id)}55`, background: `${colorOf(o.id)}12` }}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: colorOf(o.id) }} />
              <strong style={{ color: colorOf(o.id) }}>{o.label}</strong>
              <span className="text-foreground-muted">{many ? `· ${o.hint}` : `— ${o.hint}`}</span>
            </span>
          ))}
        </div>
      </Reveal>

      <div className="mt-3 grid grid-cols-3 gap-3">
        {slide.items.map((it, i) => {
          const open = isOpen(i);
          const live = view?.quiz?.items[i];
          const c = colorOf(it.answer);
          const label = slide.options.find((o) => o.id === it.answer)?.label ?? it.answer;
          return (
            <Reveal key={it.text} delay={0.15 + i * 0.06} from="scale">
              <button
                type="button"
                onClick={() => reveal(i, !open)}
                disabled={isPrint}
                aria-pressed={open}
                className={cn(
                  'relative flex w-full flex-col overflow-hidden rounded-2xl border p-3.5 text-left shadow-sm transition-all duration-300',
                  many ? 'h-[186px]' : 'h-[178px]',
                  open ? 'border-2' : 'border-border bg-surface hover:-translate-y-0.5 hover:border-accent/50! hover:shadow-md',
                )}
                style={open ? { borderColor: c, background: `${c}0f` } : undefined}
              >
                <span className="font-mono text-[11.5px] text-foreground-subtle">Q{i + 1}</span>
                <p className={cn('mt-0.5 font-semibold leading-snug text-foreground', many ? 'text-[13px]' : 'text-[15px]')}>{it.text}</p>
                <div className="mt-auto">
                  <AnimatePresence mode="wait" initial={false}>
                    {open ? (
                      <motion.div key="a" initial={isPrint ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold uppercase tracking-wider text-white" style={{ background: c }}>
                          <FiCheckCircle className="h-3 w-3" /> {label}
                          {live?.hasResponses && (
                            <span className="ml-1 font-mono normal-case opacity-90">· {live.percents[it.answer] ?? 0}% got it</span>
                          )}
                        </span>
                        <p className="mt-1.5 text-[12.5px] leading-snug text-foreground-muted">{it.why}</p>
                      </motion.div>
                    ) : (
                      <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        {live && <Poll options={slide.options} percents={live.percents} has={live.hasResponses} colorOf={colorOf} />}
                        {!(many && live?.hasResponses) && (
                          <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-foreground-subtle">
                            <FiEye className="h-3.5 w-3.5" /> Click to reveal
                          </p>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </button>
            </Reveal>
          );
        })}
        {cells % 3 !== 0 && slide.footnote && (
          <Reveal delay={0.5} className={cn(cells % 3 === 1 && 'col-span-2')}>
            <div className={cn('flex flex-col justify-center rounded-2xl border border-dashed border-border bg-surface-muted/50 p-4', many ? 'h-[186px]' : 'h-[178px]')}>
              <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">
                <FiInfo className="h-3.5 w-3.5" /> Note
              </p>
              <p className="mt-1.5 text-[13.5px] leading-snug text-foreground-muted">{slide.footnote}</p>
            </div>
          </Reveal>
        )}
      </div>

      {cells % 3 === 0 && slide.footnote && <p className="mt-2 text-[11.5px] italic text-foreground-subtle">{slide.footnote}</p>}

      {!isPrint && (
        <div className="mt-2.5 flex items-center justify-between">
          <p className="text-[13px] text-foreground-subtle">
            Revealed <span className="font-mono font-semibold text-foreground">{revealedCount}</span> / {slide.items.length}
            {view && (
              <>
                {' · '}
                <span className="font-mono font-semibold text-foreground">{view.stats.submitted}</span> submitted
              </>
            )}
            {mode !== 'offline' && !canControl && <span className="ml-2 text-highlight">· log in as admin here to reveal on phones</span>}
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

function Poll({
  options,
  percents,
  has,
  colorOf,
}: {
  options: { id: string; label: string }[];
  percents: Record<string, number>;
  has: boolean;
  colorOf: (id: string) => string;
}) {
  if (!has) return <p className="text-[12px] italic text-foreground-subtle">Waiting for answers…</p>;
  return (
    <div className="space-y-[3px]">
      {options.map((o) => {
        const pct = percents[o.id] ?? 0;
        const color = colorOf(o.id);
        return (
          <div key={o.id} className="flex items-center gap-2">
            <span className="w-[92px] truncate text-[11px] font-semibold text-foreground-muted">{o.label}</span>
            <div className="h-[7px] flex-1 overflow-hidden rounded-full bg-surface-muted">
              <motion.div
                className="h-full rounded-full"
                style={{ background: color }}
                initial={false}
                animate={{ width: `${pct}%` }}
                transition={{ type: 'spring', stiffness: 80, damping: 18 }}
              />
            </div>
            <span className="w-8 text-right font-mono text-[11px] font-semibold tabular-nums" style={{ color }}>
              {pct}%
            </span>
          </div>
        );
      })}
    </div>
  );
}
