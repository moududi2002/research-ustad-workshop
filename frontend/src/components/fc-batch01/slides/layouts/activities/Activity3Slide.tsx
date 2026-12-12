// src/components/fc-batch01/slides/layouts/activities/Activity3Slide.tsx
'use client';

// Activity 3 — Map Your Research Goal (live).
// Front: the form + preview card (demo) with "Show responses".
// "Show responses" flips the whole slide over: the back is a card table
// where every submitted goal card lies face-down.

import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FiCornerUpLeft, FiLayers, FiShuffle } from 'react-icons/fi';
import type { ActivityGoalSlide } from '@/data/fc-batch01/types';
import SlideFrame, { STAGE_H, STAGE_W } from '../../primitives/SlideFrame';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import CardTable, { CardZoom, pickRandom } from '../../../live/goal-cards/CardTable';
import { useSlideLive } from './useSlideLive';
import { GoalLocal } from './GoalLocal';
import { SmallButton } from './Activity1Slide';

export function ActivityGoal({ slide }: { slide: ActivityGoalSlide }) {
  const live = useSlideLive(slide.live);
  const reduce = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());

  const cards = useMemo(() => live.view?.goal?.cards ?? [], [live.view]);
  const count = cards.length;
  const isLive = live.mode !== 'offline';

  if (!isLive) return <GoalLocal slide={slide} />;

  const open = (id: string | null) => {
    if (id) setSeen((s) => new Set(s).add(id));
    setOpenId(id);
  };
  const step = (d: number) => {
    if (!openId) return;
    const i = cards.findIndex((c) => c.id === openId);
    open(cards[(i + d + cards.length) % cards.length]?.id ?? null);
  };
  const openCard = cards.find((c) => c.id === openId);

  const status = <LiveStatusPill status={live.mode} endsAt={live.view?.windowEndsAt} offsetMs={live.offsetMs} />;
  const qr = <QrBadge url={live.joinUrl} onOpen={() => setQrOpen(true)} />;
  const qrOverlay = (
    <AnimatePresence>
      {qrOpen && live.joinUrl && (
        <StageOverlay onClose={() => setQrOpen(false)}>
          <QrBig url={live.joinUrl} />
        </StageOverlay>
      )}
    </AnimatePresence>
  );

  return (
    <div className="relative" style={{ width: STAGE_W, height: STAGE_H, perspective: 2600 }}>
      <motion.div
        className="relative h-full w-full"
        style={{ transformStyle: 'preserve-3d' }}
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={reduce ? { duration: 0 } : { duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
      >
        {/* ---------- front: the form ---------- */}
        <div
          className="absolute inset-0"
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          aria-hidden={flipped}
          inert={flipped}
        >
          <GoalLocal
            slide={slide}
            status={status}
            aside={qr}
            overlay={!flipped ? qrOverlay : undefined}
            extraButton={
              <SmallButton primary onClick={() => setFlipped(true)} icon={<FiLayers />}>
                Show responses
                <span className="ml-0.5 rounded-full bg-white/25 px-1.5 font-mono text-[11.5px]">{count}</span>
              </SmallButton>
            }
          />
        </div>

        {/* ---------- back: the card table ---------- */}
        <div
          className="absolute inset-0"
          style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          aria-hidden={!flipped}
          inert={!flipped}
        >
          <SlideFrame
            noHeader
            bodyClassName="pt-8"
            className="bg-surface"
            overlay={
              <>
                {flipped && qrOverlay}
                <AnimatePresence>
                  {openCard && (
                    <CardZoom
                      card={openCard}
                      number={cards.indexOf(openCard) + 1}
                      footer="Research Foundation Course · Batch 01"
                      onClose={() => setOpenId(null)}
                      onStep={step}
                    />
                  )}
                </AnimatePresence>
              </>
            }
          >
            <div className="flex items-start justify-between gap-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-highlight/10 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.18em] text-highlight">
                    Activity 03 · Responses
                  </span>
                  {status}
                </div>
                <h2 className="mt-2 font-serif text-[34px] font-medium leading-tight">
                  Research goal cards <span className="font-mono text-[22px] text-foreground-subtle">· {count}</span>
                </h2>
                <p className="text-[13.5px] text-foreground-muted">
                  Click a card to open it · drag the top card of a pile onto any slot · piles show ×n
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-2">
                  <SmallButton
                    primary
                    icon={<FiShuffle />}
                    disabled={!count}
                    onClick={() => open(pickRandom(cards, seen))}
                  >
                    Random pick
                  </SmallButton>
                  <SmallButton icon={<FiCornerUpLeft />} onClick={() => { setOpenId(null); setFlipped(false); }}>
                    Back to form
                  </SmallButton>
                </div>
                {qr}
              </div>
            </div>

            <div className="mt-5 flex justify-center">
              <CardTable slug={slide.live!.slug} cards={cards} seen={seen} onOpen={(id) => open(id)} />
            </div>
          </SlideFrame>
        </div>
      </motion.div>
    </div>
  );
}
