// src/components/fc-batch01/slides/layouts/IcebreakerSlideView.tsx
'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  FiBarChart2,
  FiCheck,
  FiChevronRight,
  FiClock,
  FiLock,
  FiMaximize2,
  FiMessageCircle,
  FiMic,
  FiStar,
  FiUser,
  FiX,
} from 'react-icons/fi';
import type { IcebreakerSlide } from '@/data/fc-batch01/types';
import type { IcebreakerPublicView } from '@/data/fc-batch01/live/types';
import SlideFrame from '../primitives/SlideFrame';
import Reveal from '../primitives/Reveal';
import { useIsPrint } from '../primitives/DeckMode';
import { FillBoxes, PercentBars } from '../../live/LiveVisuals';
import QuestionResultView from '../../live/QuestionResult';
import {
  useHasAdminToken,
  useIcebreakerLive,
  useOrigin,
  useSecondsLeft,
} from '@/lib/fc-batch01/useIcebreaker';
import { adminAction } from '@/lib/fc-batch01/icebreaker-client';
import { cn } from '@/lib/utils';

export function Icebreaker({ slide }: { slide: IcebreakerSlide }) {
  const isPrint = useIsPrint();
  const origin = useOrigin();
  const joinUrl = origin ? `${origin}${slide.joinPath}` : '';
  const { view, offset } = useIcebreakerLive(slide.slug, { enabled: !isPrint });

  const [qrOpen, setQrOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);

  const exp = view?.results[slide.experience.questionId];
  const int = view?.results[slide.interest.questionId];

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9 pb-3"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <Overlay key="qr" onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} />
            </Overlay>
          )}
          {panelOpen && (
            <Overlay key="panel" onClose={() => setPanelOpen(false)}>
              <ResponsePanel slide={slide} view={view} offsetMs={offset.current} onClose={() => setPanelOpen(false)} />
            </Overlay>
          )}
        </AnimatePresence>
      }
    >
      {/* ---------- Banner + QR ---------- */}
      <div className="flex items-stretch gap-4">
        <Reveal from="left" className="flex-1">
          <div className="relative flex h-[110px] items-center overflow-hidden rounded-2xl bg-gradient-to-r from-accent to-teal-900 px-7 text-white shadow-md">
            <svg aria-hidden className="absolute -right-6 -top-10 h-[180px] w-[180px] opacity-15" viewBox="0 0 100 100">
              <path d="M50 5 L60 40 L95 50 L60 60 L50 95 L40 60 L5 50 L40 40 Z" fill="white" />
            </svg>
            <div>
              <p className="font-serif text-[34px] font-semibold uppercase leading-none tracking-wide">
                {slide.banner.title}
              </p>
              <p className="mt-2 text-[18px] font-semibold text-white/95">{slide.banner.subtitle}</p>
              <p className="mt-0.5 text-[13.5px] text-white/75">{slide.banner.line}</p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1} from="right">
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            disabled={isPrint || !joinUrl}
            className="group flex h-[110px] items-center gap-3 rounded-2xl border border-border bg-surface px-3 text-left shadow-sm transition-colors hover:border-accent!"
            aria-label="Show QR code larger"
          >
            <span className="rounded-lg bg-white p-1.5">
              {joinUrl ? (
                <QRCodeSVG value={joinUrl} size={78} marginSize={0} />
              ) : (
                <span className="block h-[78px] w-[78px] rounded bg-surface-muted" />
              )}
            </span>
            <span className="w-[92px] text-[12px] leading-snug text-foreground-muted">
              <span className="block text-[13px] font-bold text-foreground">Scan to answer</span>
              Questions 02 – 04
              {!isPrint && (
                <span className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-accent">
                  <FiMaximize2 className="h-3 w-3" aria-hidden /> Enlarge
                </span>
              )}
            </span>
          </button>
        </Reveal>
      </div>

      {/* ---------- Four parts ---------- */}
      <div className="mt-3.5 grid grid-cols-[1fr_1.32fr] gap-3.5">
        {/* 01 */}
        <Reveal delay={0.15}>
          <Part n="01" title={slide.introduce.title} className="h-[218px]">
            <ul className="mt-3 space-y-2.5">
              {slide.introduce.points.map((p, i) => (
                <li key={p} className="flex items-center gap-3 text-[16px] font-medium">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft text-accent">
                    {i === 0 ? <FiUser className="h-3.5 w-3.5" /> : i === 1 ? <FiStar className="h-3.5 w-3.5" /> : <FiBarChart2 className="h-3.5 w-3.5" />}
                  </span>
                  {p}
                </li>
              ))}
            </ul>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-highlight/10 px-3 py-1 text-[12px] font-semibold text-highlight">
              <FiMic className="h-3 w-3" aria-hidden /> {slide.introduce.note}
            </p>
          </Part>
        </Reveal>

        {/* 02 */}
        <Reveal delay={0.22}>
          <Part
            n="02"
            title={slide.experience.title}
            live={liveTag(view, slide.experience.questionId)}
            className="h-[218px]"
          >
            <p className="mt-0.5 text-[13px] text-foreground-subtle">{slide.experience.prompt}</p>
            <div className="mt-2.5">
              <FillBoxes
                options={slide.experience.options}
                percents={exp?.kind === 'choice' ? exp.percents : undefined}
                size="sm"
                animate={!isPrint}
              />
            </div>
          </Part>
        </Reveal>

        {/* 03 */}
        <Reveal delay={0.29}>
          <Part
            n="03"
            title={slide.interest.title}
            live={liveTag(view, slide.interest.questionId)}
            className="h-[200px]"
          >
            <div className="mt-3">
              <PercentBars
                options={slide.interest.options}
                percents={int?.kind === 'choice' ? int.percents : undefined}
                size="sm"
                columns={2}
                animate={!isPrint}
              />
            </div>
          </Part>
        </Reveal>

        {/* 04 */}
        <Reveal delay={0.36}>
          <Part
            n="04"
            title={slide.dream.title}
            live={liveTag(view, slide.dream.questionId)}
            className="flex h-[200px] flex-col"
          >
            <p className="mt-3 font-serif text-[21px] italic leading-snug text-foreground">
              {slide.dream.prompt}
            </p>
            <p className="mt-auto rounded-xl bg-highlight/10 px-4 py-2.5 text-center font-serif text-[18px] font-semibold text-highlight">
              {slide.dream.closing}
            </p>
          </Part>
        </Reveal>
      </div>

      {/* ---------- View response ---------- */}
      {!isPrint && (
        <div className="mt-2.5 flex justify-center">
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
        </div>
      )}

    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */

function liveTag(view: IcebreakerPublicView | null, qid: string): 'open' | 'done' | undefined {
  if (!view || view.status === 'idle') return undefined;
  const idx = view.questions.findIndex((q) => q.id === qid);
  if (view.status === 'live' && idx === view.currentIndex) return 'open';
  if (idx >= 0 && idx <= view.currentIndex) return 'done';
  if (view.status === 'ended') return 'done';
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
        'rounded-2xl border bg-surface px-5 py-4 shadow-sm transition-colors',
        live === 'open' ? 'border-highlight/60! ring-2 ring-highlight/20' : 'border-border',
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <h3 className="flex items-baseline gap-2 text-[18px] leading-none">
          <span className="font-mono text-[14px] font-bold text-accent">{n}.</span>
          {title}
        </h3>
        {live === 'open' && (
          <span className="rounded-full bg-highlight px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-white">
            Live now
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

function QrBig({ url }: { url: string }) {
  return (
    <motion.div
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.9, opacity: 0 }}
      className="flex flex-col items-center rounded-3xl bg-surface p-8 shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <p className="text-[13px] font-bold uppercase tracking-[0.18em] text-accent">Scan to answer</p>
      <div className="mt-4 rounded-2xl bg-white p-4">
        <QRCodeSVG value={url} size={400} marginSize={0} />
      </div>
      <p className="mt-4 font-mono text-[18px] font-semibold text-foreground">
        {url.replace(/^https?:\/\//, '')}
      </p>
      <p className="mt-1 text-[13px] text-foreground-subtle">
        Questions open when the instructor starts responses · click anywhere to close
      </p>
    </motion.div>
  );
}

function Overlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Response card                                                       */
/* ------------------------------------------------------------------ */

function ResponsePanel({
  slide,
  view,
  offsetMs,
  onClose,
}: {
  slide: IcebreakerSlide;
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
  const total = view?.questions.length ?? 3;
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
      setErr(e instanceof Error ? e.message : 'Could not move to the next question');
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
      {/* header */}
      <div className="flex items-start justify-between gap-6">
        <div>
          <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-accent">
            <FiMessageCircle className="h-3.5 w-3.5" aria-hidden /> Live responses
          </p>
          <h3 className="mt-2 font-serif text-[30px] font-medium leading-tight">
            {q ? q.label : 'Your Research Experience'}
          </h3>
          <p className="mt-1 text-[15px] text-foreground-muted">{q?.prompt ?? slide.experience.prompt}</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusPill status={status} accepting={accepting} secs={secs} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full border border-border p-2 text-foreground-muted hover:text-foreground"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* question tabs */}
      <div className="mt-4 flex gap-2">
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
              {String(i + 2).padStart(2, '0')} · {qq.label}
            </button>
          );
        })}
      </div>

      {/* result */}
      <div className="mt-5 min-h-0 flex-1 overflow-hidden">
        {!view ? (
          <Centered>Connecting to live responses…</Centered>
        ) : status === 'idle' ? (
          <Centered>
            <FiLock className="mb-3 h-8 w-8 text-foreground-subtle" aria-hidden />
            Waiting for the admin to start responses from the admin panel.
          </Centered>
        ) : q ? (
          <motion.div key={q.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full">
            <QuestionResultView question={q} result={result} size="lg" />
            {result && !result.hasResponses && q.visual !== 'cloud' && (
              <p className="mt-3 text-center text-[13px] italic text-foreground-subtle">
                No answers yet — bars fill as students respond.
              </p>
            )}
          </motion.div>
        ) : null}
      </div>

      {/* footer */}
      <div className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-4">
        <p className="text-[12.5px] text-foreground-subtle">
          Percentages only · counts are visible in the admin panel
          {err && <span className="ml-2 font-semibold text-danger">· {err}</span>}
        </p>
        <div className="flex items-center gap-3">
          {!hasToken && status === 'live' && (
            <span className="text-[12px] text-foreground-subtle">Log in as admin in this browser to control</span>
          )}
          <button
            type="button"
            onClick={next}
            disabled={!canNext}
            title={status !== 'live' ? 'Start responses from the admin panel first' : undefined}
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

function StatusPill({
  status,
  accepting,
  secs,
}: {
  status: 'idle' | 'live' | 'ended';
  accepting: boolean;
  secs: number | null;
}) {
  if (status === 'idle')
    return <Pill className="bg-surface-muted text-foreground-subtle">Not started</Pill>;
  if (status === 'ended') return <Pill className="bg-accent-soft text-accent">Finished</Pill>;
  if (!accepting) return <Pill className="bg-danger/10 text-danger">Time’s up</Pill>;
  const m = Math.floor((secs ?? 0) / 60);
  const s = String((secs ?? 0) % 60).padStart(2, '0');
  return (
    <Pill className={cn('bg-highlight/10 text-highlight', (secs ?? 0) <= 10 && 'animate-pulse')}>
      <FiClock className="h-3.5 w-3.5" aria-hidden />
      <span className="font-mono tabular-nums">
        {m}:{s}
      </span>
    </Pill>
  );
}

function Pill({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-bold', className)}>
      {children}
    </span>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center text-[16px] text-foreground-muted">
      {children}
    </div>
  );
}
