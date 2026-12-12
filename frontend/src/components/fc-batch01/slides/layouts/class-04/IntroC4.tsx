// src/components/fc-batch01/slides/layouts/class-04/IntroC4.tsx
'use client';

// Session 04 opening: speakers (three), learning objectives and the live
// ice-breaker “Can machines think and learn?”.

import Image from 'next/image';
import { Fragment, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiCheck, FiEye, FiEyeOff } from 'react-icons/fi';
import type { C4IcebreakerSlide, C4ObjectivesSlide, C4SpeakersSlide } from '@/data/fc-batch01/class-04/slide-types';
import { mindData } from '@/data/fc-batch01/class-04/live-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { C4, C4Glyph } from './C4Icons';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Speakers — three cards                                              */
/* ------------------------------------------------------------------ */

export function C4Speakers({ slide }: { slide: C4SpeakersSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-3 gap-5">
        {slide.speakers.map((sp, i) => {
          const keynote = sp.role === 'Keynote Speaker';
          return (
            <Reveal key={sp.name} delay={0.1 + i * 0.12} from="up">
              <article className="flex h-[470px] flex-col rounded-3xl border border-border bg-surface p-5 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-2xl border border-border bg-accent-soft">
                    {sp.image && <Image src={sp.image} alt={sp.name} fill sizes="92px" className="object-cover object-top" />}
                  </div>
                  <span
                    className={cn(
                      'rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em]',
                      keynote ? 'bg-accent text-white' : 'bg-highlight/15 text-highlight',
                    )}
                  >
                    {sp.role}
                  </span>
                </div>
                <h3 className="mt-3 font-serif text-[23px] font-semibold leading-tight">{sp.name}</h3>
                <ul className="mt-1.5 space-y-0.5 text-[13.5px] leading-snug text-foreground-muted">
                  {sp.designations.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
                <div className="mt-3 space-y-1.5">
                  {sp.highlights.slice(0, 3).map((h) => (
                    <div key={h.label} className="rounded-xl border border-border bg-background/60 px-3.5 py-1">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-foreground-subtle">{h.label}</p>
                      <p className="text-[14px] font-bold leading-snug">{h.value}</p>
                      {h.detail && <p className="text-[11.5px] leading-snug text-foreground-subtle">{h.detail}</p>}
                    </div>
                  ))}
                </div>
                {sp.focus && (
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                    {sp.focus.slice(0, 3).map((f) => (
                      <span key={f} className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            </Reveal>
          );
        })}
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Learning objectives — a path of seven stops                         */
/* ------------------------------------------------------------------ */

export function C4Objectives({ slide }: { slide: C4ObjectivesSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="relative">
        <svg viewBox="0 0 1152 440" className="absolute inset-0 h-[440px] w-full" aria-hidden>
          <motion.path
            d="M 72 105 H 1080 Q 1140 105 1140 220 Q 1140 335 1080 335 H 220"
            fill="none"
            stroke={C4.secondary}
            strokeWidth="3"
            strokeDasharray="8 8"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.6, ease: 'easeInOut' }}
          />
        </svg>
        <div className="relative grid h-[440px] grid-cols-4 grid-rows-2 gap-x-6 gap-y-10">
          {slide.objectives.map((o, i) => {
            // 4 on the first row (left → right), 3 on the second (right → left)
            const row = i < 4 ? 1 : 2;
            const col = i < 4 ? i + 1 : 4 - (i - 4);
            return (
              <Reveal key={o.text} delay={0.2 + i * 0.12} from="scale" style={{ gridRow: row, gridColumn: col }}>
                <div className="flex h-full flex-col rounded-2xl border border-border bg-surface p-4 shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ background: i % 2 ? C4.secondary : C4.primary }}>
                      <C4Glyph name={o.icon} className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-[13px] font-bold text-foreground-subtle">{String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <p className="mt-4 text-[19px] font-semibold leading-snug">{o.text}</p>
                </div>
              </Reveal>
            );
          })}
          <Reveal delay={1.1} from="scale" style={{ gridRow: 2, gridColumn: 1 }}>
            <div className="flex h-full flex-col items-center justify-center rounded-2xl p-4 text-center text-white" style={{ background: C4.support }}>
              <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-white/70">Today</p>
              <p className="mt-2 text-[18px] font-semibold leading-snug">{slide.footer}</p>
            </div>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Ice-breaker — mind meter (live)                                     */
/* ------------------------------------------------------------------ */

export function C4Icebreaker({ slide }: { slide: C4IcebreakerSlide }) {
  const { isPrint, view, mode, offsetMs, canControl, joinUrl } = useSlideLive(slide.live);
  const { busy, error, run } = usePresenterAction();
  const [qrOpen, setQrOpen] = useState(false);
  const [localKey, setLocalKey] = useState(false);
  const d = mindData(view);
  const serverKey = Boolean(d?.learn.best);
  const showKey = serverKey || localKey;
  const serverDriven = mode !== 'offline' && canControl;

  const toggleKey = () => {
    const next = !showKey;
    if (serverDriven && slide.live) void run('key', () => activityAdmin(slide.live!.slug, 'reveal', { itemId: '_key', revealed: next }));
    setLocalKey(next);
  };

  const learn = d
    ? d.learn.options.map((o, i) => ({ label: o.label, pct: d.learn.percents[o.id] ?? 0, best: o.id === d.learn.best || (localKey && i === slide.learnBest) }))
    : slide.learnOptions.map((label, i) => ({ label, pct: 0, best: showKey && i === slide.learnBest }));
  const counts = d?.understand.counts ?? Array.from({ length: 11 }, () => 0);
  const maxCount = Math.max(1, ...counts);
  const dataOptions = d?.data.options.map((o) => o.label) ?? slide.dataOptions;
  const optionIds = d?.data.options.map((o) => o.id) ?? slide.dataOptions.map((_, i) => String(i));
  const keyFor = (sysIndex: number, sysId: string) =>
    d?.data.key ? optionIds.indexOf(d.data.key[sysId]) : showKey ? sysIndex : -1;

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-8"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="Three quick questions — answer on your phone" />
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
          <div className="flex h-[92px] w-[92px] flex-col items-center justify-center rounded-2xl text-white shadow-sm" style={{ background: C4.support }}>
            <motion.span key={d?.submissions ?? 0} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="font-serif text-[32px] font-semibold leading-none">
              {d?.submissions ?? 0}
            </motion.span>
            <span className="mt-1 text-[10.5px] uppercase tracking-wider text-white/70">answers</span>
          </div>
        </Reveal>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_372px] gap-4">
        {/* systems × data matrix */}
        <Reveal delay={0.15}>
          <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
            <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.14em] text-accent">
              <span className="mr-1.5 font-mono">3</span> {slide.questions[2]}
            </p>
            <div className="grid grid-cols-[236px_repeat(4,1fr)] gap-1.5">
              <span className="self-end pb-1 text-[11.5px] italic text-foreground-subtle">{slide.intro}</span>
              {dataOptions.map((o) => (
                <span key={o} className="flex items-end justify-center px-1 pb-1 text-center text-[11px] font-semibold leading-tight text-foreground-muted">
                  {o}
                </span>
              ))}
              {slide.systems.map((sys, si) => (
                <Fragment key={sys.id}>
                  <div className="flex h-[64px] items-center gap-2.5 rounded-xl bg-surface-muted/70 px-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: si % 2 ? C4.secondary : C4.primary }}>
                      <C4Glyph name={sys.icon} className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[13.5px] font-semibold leading-snug">{sys.label}</span>
                  </div>
                  {optionIds.map((oid, oi) => {
                    const pct = d?.data.matrix[sys.id]?.[oid] ?? 0;
                    const isKey = keyFor(si, sys.id) === oi;
                    return (
                      <div
                        key={oid}
                        className={cn('relative flex h-[64px] items-center justify-center overflow-hidden rounded-xl border', isKey ? 'border-2 !border-[#2F7D62]' : 'border-border')}
                      >
                        <motion.span
                          className="absolute inset-0"
                          style={{ background: C4.primary }}
                          initial={false}
                          animate={{ opacity: Math.min(0.85, pct / 100) }}
                          transition={{ duration: 0.5 }}
                        />
                        <span className={cn('relative font-mono text-[16px] font-bold', pct >= 45 ? 'text-white' : 'text-foreground')}>
                          {d && d.submissions > 0 ? `${pct}%` : '—'}
                        </span>
                        {isKey && <FiCheck className="absolute right-1.5 top-1.5 h-4 w-4 text-[#2F7D62]" style={pct >= 45 ? { color: '#fff' } : undefined} />}
                      </div>
                    );
                  })}
                </Fragment>
              ))}
            </div>
          </div>
        </Reveal>

        <div className="flex flex-col gap-3">
          <Reveal delay={0.25} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-accent">
                <span className="mr-1.5 font-mono">1</span> {slide.questions[0]}
              </p>
              <ul className="mt-2 space-y-1.5">
                {learn.map((o) => (
                  <li key={o.label} className={cn('relative overflow-hidden rounded-lg border px-2.5 py-1.5', o.best ? 'border-2 !border-[#2F7D62]' : 'border-border')}>
                    <motion.span className="absolute inset-y-0 left-0 bg-[#C99589]/35" initial={false} animate={{ width: `${o.pct}%` }} transition={{ duration: 0.6 }} />
                    <span className="relative flex items-center justify-between gap-2 text-[12.5px] leading-snug">
                      <span className={cn(o.best && 'font-bold')}>{o.label}</span>
                      <span className="font-mono font-bold">{o.pct}%</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.35} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-accent">
                <span className="mr-1.5 font-mono">2</span> {slide.questions[1]}
              </p>
              <div className="mt-2 flex h-[70px] items-end gap-1">
                {counts.map((c, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center justify-end gap-0.5">
                    {c > 0 && <span className="font-mono text-[10px] text-foreground-subtle">{c}</span>}
                    <motion.span
                      className="w-full rounded-t"
                      style={{ background: i < 4 ? C4.primary : i > 6 ? C4.secondary : C4.soft }}
                      initial={false}
                      animate={{ height: `${Math.max(3, (c / maxCount) * 52)}px` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-foreground-subtle">
                <span>0 · {d?.understand.left ?? slide.understandEnds[0]}</span>
                {d?.understand.mean != null && <span className="font-bold text-foreground">avg {d.understand.mean}</span>}
                <span>{d?.understand.right ?? slide.understandEnds[1]} · 10</span>
              </div>
            </div>
          </Reveal>
          {!isPrint && (
            <div className="flex flex-wrap items-center gap-2">
              <SmallButton onClick={toggleKey} icon={showKey ? <FiEyeOff /> : <FiEye />} busy={busy === 'key'}>
                {showKey ? 'Hide answer key' : 'Show answer key'}
              </SmallButton>
              {mode !== 'offline' && !canControl && <span className="text-[11px] text-highlight">Log in as admin to show it on phones</span>}
              {error && <span className="text-[11px] font-semibold text-danger">{error}</span>}
            </div>
          )}
          <AnimatePresence>
            {showKey && (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl bg-accent-soft/70 px-3 py-2 text-[12.5px] leading-snug">
                {d?.learn.why ?? 'Machine learning finds patterns in example data instead of being given a rule for every case.'}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </SlideFrame>
  );
}
