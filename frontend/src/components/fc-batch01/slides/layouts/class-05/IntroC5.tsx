// src/components/fc-batch01/slides/layouts/class-05/IntroC5.tsx
'use client';

// Session 05 opening: speakers (two), learning objectives (eight) and the
// live ice-breaker — a rank poll “which tasks would you give an AI first?”.

import Image from 'next/image';
import { useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { FiAlertTriangle, FiEye, FiEyeOff, FiHelpCircle } from 'react-icons/fi';
import type { C5IcebreakerSlide, C5ObjectivesSlide, C5SpeakersSlide } from '@/data/fc-batch01/class-05/slide-types';
import { rankData } from '@/data/fc-batch01/class-05/live-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { C5, C5Glyph, CardLabel } from './C5Kit';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Speakers — two wide cards                                           */
/* ------------------------------------------------------------------ */

export function C5Speakers({ slide }: { slide: C5SpeakersSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-2 gap-6">
        {slide.speakers.map((sp, i) => {
          const keynote = sp.role === 'Keynote Speaker';
          return (
            <Reveal key={sp.name} delay={0.1 + i * 0.15} from={i ? 'right' : 'left'}>
              <article className="relative flex h-[400px] flex-col overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-sm">
                <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: keynote ? C5.primary : C5.secondary }} />
                <div className="flex items-center gap-5">
                  <div className="relative h-[128px] w-[128px] shrink-0 overflow-hidden rounded-2xl border border-border bg-accent-soft">
                    {sp.image && <Image src={sp.image} alt={sp.name} fill sizes="128px" className="object-cover object-top" />}
                  </div>
                  <div>
                    <span
                      className={cn(
                        'rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em]',
                        keynote ? 'bg-accent text-white' : 'bg-highlight/15 text-highlight',
                      )}
                    >
                      {sp.role}
                    </span>
                    <h3 className="mt-3 font-serif text-[28px] font-semibold leading-tight">{sp.name}</h3>
                  </div>
                </div>
                <ul className="mt-4 space-y-1 text-[15px] leading-snug text-foreground-muted">
                  {sp.designations.map((d) => (
                    <li key={d} className="flex gap-2">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      {d}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto grid grid-cols-3 gap-2.5">
                  {sp.highlights.slice(0, 3).map((h) => (
                    <div key={h.label} className="rounded-xl border border-border bg-background/60 px-3 py-2">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-foreground-subtle">{h.label}</p>
                      <p className="mt-0.5 text-[14px] font-bold leading-snug">{h.value}</p>
                      {h.detail && <p className="text-[11.5px] leading-snug text-foreground-subtle">{h.detail}</p>}
                    </div>
                  ))}
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Objectives — 4 × 2 cards on a dashed path                            */
/* ------------------------------------------------------------------ */

export function C5Objectives({ slide }: { slide: C5ObjectivesSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="relative">
        <svg viewBox="0 0 1152 400" className="absolute inset-0 h-[400px] w-full" aria-hidden>
          <motion.path
            d="M 60 95 H 1090 Q 1140 95 1140 200 Q 1140 305 1090 305 H 60"
            fill="none"
            stroke={C5.secondary}
            strokeWidth="3"
            strokeDasharray="8 8"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.6, ease: 'easeInOut' }}
          />
        </svg>
        <div className="relative grid h-[400px] grid-cols-4 grid-rows-2 gap-x-6 gap-y-9">
          {slide.objectives.map((o, i) => {
            const row = i < 4 ? 1 : 2;
            const col = i < 4 ? i + 1 : 4 - (i - 4);
            return (
              <Reveal key={o.text} delay={0.2 + i * 0.1} from="scale" style={{ gridRow: row, gridColumn: col }}>
                <div className="flex h-full flex-col rounded-2xl border border-border bg-surface p-4 shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ background: i % 2 ? C5.secondary : C5.primary }}>
                      <C5Glyph name={o.icon} className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-[13px] font-bold text-foreground-subtle">{String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <p className="mt-3.5 text-[18.5px] font-semibold leading-snug">{o.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
      <Reveal delay={1.1}>
        <p className="mt-4 text-center text-[15px] font-semibold text-foreground-muted">
          <span className="rounded-full px-4 py-1.5 text-white" style={{ background: C5.support }}>
            {slide.footer}
          </span>
        </p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Ice-breaker — rank poll (live)                                      */
/* ------------------------------------------------------------------ */

export function C5Icebreaker({ slide }: { slide: C5IcebreakerSlide }) {
  const { isPrint, view, mode, offsetMs, joinUrl } = useSlideLive(slide.live);
  const [qrOpen, setQrOpen] = useState(false);
  const [talk, setTalk] = useState(false);
  const d = rankData(view);
  const picks = d?.picks ?? 3;
  const n = d?.submissions ?? 0;
  const items = (d?.items ?? slide.items.map((i) => ({ ...i, points: 0, firstPct: 0, pickedPct: 0 }))).slice();
  if (n > 0) items.sort((a, b) => b.points - a.points);
  const maxPts = Math.max(1, ...items.map((i) => i.points));
  const showTalk = talk || isPrint;

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-8"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note={`Tap your top ${picks} tasks in order`} />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      <div className="flex items-start justify-between gap-6">
        <div>
          <Reveal from="left" className="flex items-center gap-2.5">
            <span className="rounded-full bg-highlight/10 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.18em] text-highlight">Ice-breaker</span>
            {slide.live && !isPrint && <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} />}
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-2.5 font-serif text-[38px] font-medium leading-tight tracking-tight">{slide.title}</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-1 flex items-center gap-2 text-[14.5px] text-foreground-muted">
              {slide.steps.map((s, i) => (
                <span key={s} className="flex items-center gap-2">
                  <span className="rounded-full bg-surface-muted px-2.5 py-0.5 font-semibold text-foreground">{s}</span>
                  {i < slide.steps.length - 1 && <span className="text-foreground-subtle">→</span>}
                </span>
              ))}
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.15} from="scale" className="flex shrink-0 items-start gap-3">
          {slide.live && <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} />}
          <div className="flex h-[92px] w-[92px] flex-col items-center justify-center rounded-2xl text-white shadow-sm" style={{ background: C5.support }}>
            <motion.span key={n} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="font-serif text-[32px] font-semibold leading-none">
              {n}
            </motion.span>
            <span className="mt-1 text-[10.5px] uppercase tracking-wider text-white/70">rankings</span>
          </div>
        </Reveal>
      </div>

      <div className="mt-4 grid grid-cols-[380px_1fr] gap-5">
        <Reveal delay={0.15} from="left">
          <div className="flex h-[440px] flex-col rounded-2xl p-5 text-white shadow-sm" style={{ background: C5.primary }}>
            <p className="text-[11.5px] font-bold uppercase tracking-[0.18em] text-white/65">Imagine your thesis topic is</p>
            <p className="mt-2 font-serif text-[23px] leading-snug">“{slide.topic}”</p>
            <p className="mt-5 text-[11.5px] font-bold uppercase tracking-[0.18em] text-white/65">…and you are stuck</p>
            <ul className="mt-2 space-y-1.5">
              {slide.struggles.map((s, i) => (
                <motion.li
                  key={s}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.12 }}
                  className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-1.5 text-[14.5px]"
                >
                  <FiHelpCircle className="h-4 w-4 shrink-0 text-[#E9C7BE]" />
                  {s}
                </motion.li>
              ))}
            </ul>
          </div>
        </Reveal>

        <Reveal delay={0.25} from="right">
          <div className="flex h-[440px] flex-col rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="flex items-baseline justify-between gap-3">
              <CardLabel>{d?.question ?? slide.question}</CardLabel>
              <span className="shrink-0 text-[11px] text-foreground-subtle">bar = points · 1st {picks} · 2nd {picks - 1} · 3rd 1</span>
            </div>
            <LayoutGroup>
              <ol className="mt-3 flex-1 space-y-2">
                {items.map((it, rank) => {
                  const danger = it.id === 'write';
                  return (
                    <motion.li key={it.id} layout transition={{ type: 'spring', stiffness: 160, damping: 22 }}>
                      <div
                        className={cn(
                          'relative flex h-[50px] items-center gap-3 overflow-hidden rounded-xl border px-3',
                          danger && showTalk ? 'border-2 !border-[#B0574A]' : 'border-border',
                        )}
                      >
                        <motion.span
                          className="absolute inset-y-0 left-0"
                          style={{ background: danger ? 'rgba(176,87,74,0.18)' : rank === 0 && n > 0 ? 'rgba(58,90,120,0.22)' : 'rgba(201,149,137,0.3)' }}
                          initial={false}
                          animate={{ width: `${n ? (it.points / maxPts) * 100 : 0}%` }}
                          transition={{ duration: 0.6 }}
                        />
                        <span className="relative w-6 font-mono text-[13px] font-bold text-foreground-subtle">{n ? rank + 1 : '·'}</span>
                        <span className="relative flex-1 text-[15.5px] font-semibold">{it.label}</span>
                        {n > 0 && (
                          <span className="relative flex items-center gap-3 font-mono text-[12.5px]">
                            <span className="text-foreground-subtle">1st {it.firstPct}%</span>
                            <span className="w-12 text-right font-bold">{it.points} pt</span>
                          </span>
                        )}
                      </div>
                    </motion.li>
                  );
                })}
              </ol>
            </LayoutGroup>
            <div className="mt-2 flex min-h-[44px] items-center gap-3">
              {!isPrint && (
                <SmallButton onClick={() => setTalk((t) => !t)} icon={talk ? <FiEyeOff /> : <FiEye />}>
                  {talk ? 'Hide' : 'Discuss'}
                </SmallButton>
              )}
              <AnimatePresence>
                {showTalk && (
                  <motion.p
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-1 items-center gap-2 rounded-xl bg-[#B0574A]/10 px-3 py-2 text-[13.5px] font-semibold leading-snug"
                  >
                    <FiAlertTriangle className="h-4 w-4 shrink-0 text-[#B0574A]" />
                    {slide.takeaway}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}
