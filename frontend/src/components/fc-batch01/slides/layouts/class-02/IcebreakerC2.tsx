// src/components/fc-batch01/slides/layouts/class-02/IcebreakerC2.tsx
'use client';

// Session 02 ice-breaker — "What's Your Research Interest?"
// Think (1 min) → Share (4 questions on phones, admin-controlled) →
// Connect (group the class into broad areas). Students see % only.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiBarChart2,
  FiCheck,
  FiChevronRight,
  FiClock,
  FiLock,
  FiMessageCircle,
  FiX,
} from 'react-icons/fi';
import type { C2IcebreakerSlide } from '@/data/fc-batch01/class-02/slide-types';
import type { IcebreakerPublicView } from '@/data/fc-batch01/live/types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import { useIsPrint } from '../../primitives/DeckMode';
import { FillBoxes, PercentBars, WordCloud } from '../../../live/LiveVisuals';
import QuestionResultView from '../../../live/QuestionResult';
import { QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { useHasAdminToken, useIcebreakerLive, useOrigin, useSecondsLeft } from '@/lib/fc-batch01/useIcebreaker';
import { adminAction } from '@/lib/fc-batch01/icebreaker-client';
import { cn } from '@/lib/utils';

export function C2Icebreaker({ slide }: { slide: C2IcebreakerSlide }) {
  const isPrint = useIsPrint();
  const origin = useOrigin();
  const joinUrl = origin ? `${origin}${slide.joinPath}` : '';
  const { view, offset } = useIcebreakerLive(slide.slug, { enabled: !isPrint });
  const [qrOpen, setQrOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);

  const res = (qid: string) => {
    const r = view?.results[qid];
    return r?.kind === 'choice' ? r.percents : undefined;
  };
  const cloud = view?.results[slide.problem.questionId];

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9 pb-3"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay key="qr" onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="Questions open when the instructor starts responses" />
            </StageOverlay>
          )}
          {panelOpen && (
            <StageOverlay key="panel" onClose={() => setPanelOpen(false)}>
              <ResponsePanel view={view} offsetMs={offset.current} onClose={() => setPanelOpen(false)} />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      {/* Banner with Think – Share – Connect */}
      <div className="flex items-stretch gap-4">
        <Reveal from="left" className="flex-1">
          <div className="relative flex h-[104px] items-center justify-between gap-6 overflow-hidden rounded-2xl bg-gradient-to-r from-accent to-teal-900 px-7 text-white shadow-md">
            <svg aria-hidden className="absolute -right-8 -top-12 h-[190px] w-[190px] opacity-10" viewBox="0 0 100 100">
              <circle cx="42" cy="42" r="26" stroke="white" strokeWidth="8" fill="none" />
              <path d="M61 61 L88 88" stroke="white" strokeWidth="10" strokeLinecap="round" />
            </svg>
            <div className="min-w-0">
              <p className="whitespace-nowrap font-serif text-[26px] font-semibold leading-none">{slide.banner.title}</p>
              <p className="mt-2 text-[13px] leading-snug text-white/80">{slide.banner.line}</p>
            </div>
            <ol className="relative flex shrink-0 items-center gap-1.5">
              {slide.steps.map((s, i) => (
                <li key={s.title} className="flex items-center gap-1.5">
                  <span className="rounded-xl bg-white/12 px-2.5 py-1.5 text-center ring-1 ring-white/25">
                    <span className="block text-[14px] font-bold leading-tight">
                      {i + 1}. {s.title}
                    </span>
                    <span className="block whitespace-nowrap text-[10.5px] text-white/75">{s.detail}</span>
                  </span>
                  {i < slide.steps.length - 1 && <FiChevronRight className="h-4 w-4 text-white/60" />}
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
        <Reveal delay={0.1} from="right">
          <div className="h-[104px] [&>button]:h-[104px]">
            <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} />
          </div>
        </Reveal>
      </div>

      {/* Four questions */}
      <div className="mt-3.5 grid grid-cols-2 gap-3.5">
        <Reveal delay={0.15}>
          <Part n="01" title={slide.field.title} live={liveTag(view, slide.field.questionId)}>
            <div className="mt-3">
              <PercentBars options={slide.field.options} percents={res(slide.field.questionId)} size="sm" columns={2} animate={!isPrint} />
            </div>
          </Part>
        </Reveal>
        <Reveal delay={0.22}>
          <Part n="02" title={slide.problem.title} live={liveTag(view, slide.problem.questionId)} className="flex flex-col">
            <p className="mt-2 font-serif text-[18px] italic leading-snug text-foreground">{slide.problem.sentence}</p>
            <div className="mt-1 min-h-0 flex-1 overflow-hidden">
              {cloud?.kind === 'text' && cloud.words.length > 0 ? (
                <WordCloud words={cloud.words.slice(0, 14)} minSize={12} maxSize={24} />
              ) : (
                <p className="pt-4 text-center text-[12.5px] italic text-foreground-subtle">Answers appear here as a word cloud…</p>
              )}
            </div>
          </Part>
        </Reveal>
        <Reveal delay={0.29}>
          <Part n="03" title={slide.papers.title} live={liveTag(view, slide.papers.questionId)}>
            <div className="mt-3">
              <FillBoxes options={slide.papers.options} percents={res(slide.papers.questionId)} size="sm" animate={!isPrint} />
            </div>
          </Part>
        </Reveal>
        <Reveal delay={0.36}>
          <Part n="04" title={slide.challenge.title} live={liveTag(view, slide.challenge.questionId)}>
            <div className="mt-3">
              <PercentBars options={slide.challenge.options} percents={res(slide.challenge.questionId)} size="sm" columns={2} animate={!isPrint} />
            </div>
          </Part>
        </Reveal>
      </div>

      <div className="mt-2.5 flex items-center justify-between">
        <Reveal delay={0.45}>
          <p className="font-serif text-[17px] font-semibold text-highlight">{slide.keyMessage}</p>
        </Reveal>
        {!isPrint && (
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-accent/40! bg-surface px-5 py-2 text-[14px] font-semibold text-accent shadow-sm transition-colors hover:bg-accent hover:text-white"
          >
            <FiBarChart2 className="h-4 w-4" aria-hidden />
            View response
            {view?.status === 'live' && (
              <span className="relative ml-0.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-highlight opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-highlight" />
              </span>
            )}
          </button>
        )}
      </div>
    </SlideFrame>
  );
}

function liveTag(view: IcebreakerPublicView | null, qid: string): 'open' | 'done' | undefined {
  if (!view || view.status === 'idle') return undefined;
  const idx = view.questions.findIndex((q) => q.id === qid);
  if (view.status === 'live' && idx === view.currentIndex) return 'open';
  if (view.status === 'ended' || (idx >= 0 && idx < view.currentIndex)) return 'done';
  return undefined;
}

function Part({
  n,
  title,
  live,
  className,
  children,
}: {
  n: string;
  title: string;
  live?: 'open' | 'done';
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        'h-[214px] rounded-2xl border bg-surface px-5 py-4 shadow-sm transition-colors',
        live === 'open' ? 'border-highlight/60! ring-2 ring-highlight/20' : 'border-border',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-baseline gap-2 text-[17px] leading-tight">
          <span className="font-mono text-[13px] font-bold text-accent">{n}.</span>
          {title}
        </h3>
        {live === 'open' && (
          <span className="shrink-0 rounded-full bg-highlight px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-white">
            Live now
          </span>
        )}
        {live === 'done' && <FiCheck className="h-4 w-4 shrink-0 text-accent" aria-label="Done" />}
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Full-size response card (presenter moves students on with Next)     */
/* ------------------------------------------------------------------ */

function ResponsePanel({
  view,
  offsetMs,
  onClose,
}: {
  view: IcebreakerPublicView | null;
  offsetMs: number;
  onClose: () => void;
}) {
  const hasToken = useHasAdminToken();
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const status = view?.status ?? 'idle';
  const current = view?.currentIndex ?? -1;
  const total = view?.questions.length ?? 4;
  const shownIdx = picked ?? Math.max(0, current);
  const q = view?.questions[shownIdx];
  const result = q ? view?.results[q.id] : undefined;
  const secs = useSecondsLeft(view?.questionEndsAt, offsetMs, status === 'live');
  const accepting = status === 'live' && (secs ?? 0) > 0;
  const canNext = status === 'live' && hasToken && !busy;
  const isLast = current >= total - 1;

  const next = async () => {
    if (!view) return;
    setBusy(true);
    setErr(null);
    try {
      await adminAction(view.slug, 'next');
      setPicked(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not move on');
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ y: 30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 20, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      className="flex h-[640px] w-[1080px] flex-col rounded-3xl border border-border bg-surface p-7 shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-6">
        <div>
          <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-accent">
            <FiMessageCircle className="h-3.5 w-3.5" aria-hidden /> Live responses
          </p>
          <h3 className="mt-2 font-serif text-[30px] font-medium leading-tight">{q?.label ?? 'What’s your research interest?'}</h3>
          <p className="mt-1 text-[15px] text-foreground-muted">{q?.prompt ?? 'Start responses from the admin panel.'}</p>
        </div>
        <div className="flex items-center gap-3">
          <Status status={status} accepting={accepting} secs={secs} />
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full border border-border p-2 text-foreground-muted hover:text-foreground">
            <FiX className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {(view?.questions ?? []).map((qq, i) => {
          const opened = status === 'ended' || (status === 'live' && i <= current);
          return (
            <button
              key={qq.id}
              type="button"
              disabled={!opened}
              onClick={() => setPicked(i === current ? null : i)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors',
                i === shownIdx && opened
                  ? 'border-accent! bg-accent text-white'
                  : opened
                    ? 'border-border bg-background text-foreground-muted hover:border-accent!'
                    : 'border-dashed border-border text-foreground-subtle/60',
              )}
            >
              {!opened && <FiLock className="h-3 w-3" aria-hidden />}
              {String(i + 1).padStart(2, '0')} · {qq.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5 min-h-0 flex-1 overflow-hidden">
        {!view ? (
          <Centered>Connecting to live responses…</Centered>
        ) : status === 'idle' ? (
          <Centered>
            <FiLock className="mb-3 h-8 w-8 text-foreground-subtle" aria-hidden />
            Waiting for the admin to start responses (Admin → Class 02 → Ice-breaker).
          </Centered>
        ) : q ? (
          <motion.div key={q.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full">
            <QuestionResultView question={q} result={result} size="lg" />
          </motion.div>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-4">
        <p className="text-[12.5px] text-foreground-subtle">
          Percentages only · counts are visible in the admin panel
          {err && <span className="ml-2 font-semibold text-danger">· {err}</span>}
        </p>
        <div className="flex items-center gap-3">
          {!hasToken && status === 'live' && <span className="text-[12px] text-foreground-subtle">Log in as admin in this browser to control</span>}
          <button
            type="button"
            onClick={next}
            disabled={!canNext}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[14px] font-semibold transition-colors',
              canNext ? 'bg-accent text-white hover:bg-accent-hover' : 'cursor-not-allowed bg-surface-muted text-foreground-subtle',
            )}
          >
            {status === 'ended' ? (
              <>
                <FiCheck className="h-4 w-4" /> Finished
              </>
            ) : isLast && status === 'live' ? (
              <>
                Finish <FiCheck className="h-4 w-4" />
              </>
            ) : (
              <>
                {busy ? 'Moving…' : 'Next question'} <FiChevronRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function Status({ status, accepting, secs }: { status: 'idle' | 'live' | 'ended'; accepting: boolean; secs: number | null }) {
  const base = 'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-bold';
  if (status === 'idle') return <span className={cn(base, 'bg-surface-muted text-foreground-subtle')}>Not started</span>;
  if (status === 'ended') return <span className={cn(base, 'bg-accent-soft text-accent')}>Finished</span>;
  if (!accepting) return <span className={cn(base, 'bg-danger/10 text-danger')}>Time’s up</span>;
  return (
    <span className={cn(base, 'bg-highlight/10 text-highlight', (secs ?? 0) <= 10 && 'animate-pulse')}>
      <FiClock className="h-3.5 w-3.5" aria-hidden />
      <span className="font-mono tabular-nums">
        {Math.floor((secs ?? 0) / 60)}:{String((secs ?? 0) % 60).padStart(2, '0')}
      </span>
    </span>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex h-full flex-col items-center justify-center text-center text-[16px] text-foreground-muted">{children}</div>;
}
