// src/components/fc-batch01/live/StudentJoin.tsx
'use client';

// Student phone page for the live ice-breaker. One URL shows the
// questions one after another, as the presenter moves on.

import Image from 'next/image';
import { useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiCheckCircle, FiClock, FiLoader, FiSend, FiWifiOff } from 'react-icons/fi';
import type { IcebreakerPublicView, IcebreakerQuestionView } from '@/data/fc-batch01/live/types';
import { getClientToken, submitAnswer } from '@/lib/fc-batch01/icebreaker-client';
import { useIcebreakerLive, useSecondsLeft } from '@/lib/fc-batch01/useIcebreaker';
import QuestionResultView from './QuestionResult';
import { LIVE_COLORS } from './LiveVisuals';
import { cn } from '@/lib/utils';

const noop = () => () => {};

export default function StudentJoin({ slug, heading }: { slug: string; heading: string }) {
  const clientToken = useSyncExternalStore(noop, getClientToken, () => '');
  const { view, answered, markAnswered, error, connected, offset } = useIcebreakerLive(slug, {
    enabled: Boolean(clientToken),
    clientToken,
  });

  return (
    <div className="flex min-h-dvh flex-col bg-surface-muted">
      <header className="border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-xl items-center gap-3 px-4">
          <Image src="/RU_logo.png" alt="Research Ustad" width={28} height={28} className="rounded-md" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{heading}</p>
            <p className="text-[11px] uppercase tracking-[0.14em] text-accent">Live ice-breaker</p>
          </div>
          {view && !connected && (
            <FiWifiOff className="ml-auto h-4 w-4 text-foreground-subtle" aria-label="Reconnecting" />
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">
        {!view ? (
          <Card>
            {error ? (
              <p className="text-center text-sm text-danger">{error}</p>
            ) : (
              <p className="flex items-center justify-center gap-2 text-sm text-foreground-muted">
                <FiLoader className="h-4 w-4 animate-spin" /> Connecting…
              </p>
            )}
          </Card>
        ) : (
          <Body
            view={view}
            answered={answered}
            clientToken={clientToken}
            offsetMs={offset.current}
            onAnswered={markAnswered}
          />
        )}
      </main>

      <footer className="pb-6 text-center text-[11px] text-foreground-subtle">
        Research Ustad · Only percentages are shown — your answer is anonymous
      </footer>
    </div>
  );
}

function Body({
  view,
  answered,
  clientToken,
  offsetMs,
  onAnswered,
}: {
  view: IcebreakerPublicView;
  answered: string[];
  clientToken: string;
  offsetMs: number;
  onAnswered: (qid: string, v?: IcebreakerPublicView) => void;
}) {
  const secs = useSecondsLeft(view.questionEndsAt, offsetMs, view.status === 'live');
  const q = view.questions[view.currentIndex];
  const total = view.questions.length;

  if (view.status === 'idle' || !q) {
    return (
      <Card>
        <div className="flex flex-col items-center py-6 text-center">
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
            <span className="absolute inset-0 animate-ping rounded-full bg-accent/20" />
            <FiClock className="h-6 w-6" />
          </span>
          <h1 className="mt-5 font-serif text-2xl">Welcome! 👋</h1>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-foreground-muted">
            Keep this page open. The questions will appear here as soon as your instructor starts.
          </p>
        </div>
      </Card>
    );
  }

  if (view.status === 'ended') {
    return (
      <div className="space-y-4">
        <Card>
          <div className="py-2 text-center">
            <FiCheckCircle className="mx-auto h-10 w-10 text-accent" />
            <h1 className="mt-3 font-serif text-2xl">Thank you!</h1>
            <p className="mt-1 text-sm text-foreground-muted">Your curiosity is the beginning of discovery.</p>
          </div>
        </Card>
        {view.questions.map((qq) => (
          <Card key={qq.id}>
            <p className="mb-3 text-sm font-semibold">{qq.label}</p>
            <QuestionResultView question={qq} result={view.results[qq.id]} size="sm" />
          </Card>
        ))}
      </div>
    );
  }

  const done = answered.includes(q.id);
  const accepting = view.accepting && (secs ?? 0) > 0;

  return (
    <div className="space-y-4">
      {/* progress */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {view.questions.map((qq, i) => (
            <span
              key={qq.id}
              className={cn(
                'h-1.5 w-10 rounded-full',
                i < view.currentIndex ? 'bg-accent/50' : i === view.currentIndex ? 'bg-accent' : 'bg-border',
              )}
            />
          ))}
        </div>
        <span className="text-xs font-medium text-foreground-subtle">
          Question {view.currentIndex + 1} of {total}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={q.id + (done ? '-done' : '')}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          {done || !accepting ? (
            <div className="space-y-4">
              <Card>
                {done ? (
                  <p className="flex items-center gap-2 text-sm font-semibold text-accent">
                    <FiCheckCircle className="h-4 w-4" /> Answer received — thank you!
                  </p>
                ) : (
                  <p className="flex items-center gap-2 text-sm font-semibold text-danger">
                    <FiClock className="h-4 w-4" /> Time’s up for this question
                  </p>
                )}
                <p className="mt-1 text-xs text-foreground-subtle">
                  The next question will appear here automatically.
                </p>
              </Card>
              <Card>
                <p className="mb-3 text-sm font-semibold">{q.label} · live results</p>
                <QuestionResultView question={q} result={view.results[q.id]} size="sm" />
              </Card>
            </div>
          ) : (
            <AnswerForm
              key={q.id}
              slug={view.slug}
              question={q}
              clientToken={clientToken}
              secs={secs}
              onAnswered={onAnswered}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function AnswerForm({
  slug,
  question,
  clientToken,
  secs,
  onAnswered,
}: {
  slug: string;
  question: IcebreakerQuestionView;
  clientToken: string;
  secs: number | null;
  onAnswered: (qid: string, v?: IcebreakerPublicView) => void;
}) {
  const [choice, setChoice] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const max = question.maxLength ?? 140;

  const ready = question.type === 'single' ? Boolean(choice) : text.trim().length >= 3;

  const send = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const v = await submitAnswer(slug, {
        questionId: question.id,
        clientToken,
        ...(question.type === 'single' ? { optionId: choice! } : { text: text.trim() }),
      });
      onAnswered(question.id, v);
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 409) onAnswered(question.id);
      else setErr(e instanceof Error ? e.message : 'Could not send your answer');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">{question.label}</p>
          <h1 className="mt-1.5 font-serif text-xl leading-snug">{question.prompt}</h1>
        </div>
        {secs !== null && (
          <span
            className={cn(
              'flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold tabular-nums',
              secs <= 10 ? 'animate-pulse bg-danger/10 text-danger' : 'bg-highlight/10 text-highlight',
            )}
          >
            <FiClock className="h-3 w-3" />
            {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
          </span>
        )}
      </div>

      {question.type === 'single' ? (
        <div className="mt-5 space-y-2.5">
          {(question.options ?? []).map((o, i) => {
            const on = choice === o.id;
            const color = LIVE_COLORS[i % LIVE_COLORS.length];
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => setChoice(o.id)}
                aria-pressed={on}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-left text-[15px] font-medium transition-all active:scale-[0.99]',
                  on ? 'shadow-md' : 'border-border! bg-background',
                )}
                style={on ? { borderColor: color, background: `${color}14` } : undefined}
              >
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2"
                  style={{ borderColor: color }}
                >
                  {on && <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />}
                </span>
                {o.label}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-5">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, max))}
            rows={4}
            placeholder="e.g. Early detection of dengue outbreaks in Dhaka"
            className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-[15px] outline-none focus:border-accent! focus:ring-2 focus:ring-accent/20"
          />
          <p className="mt-1 text-right text-[11px] text-foreground-subtle">
            {text.length}/{max}
          </p>
        </div>
      )}

      {err && <p className="mt-3 text-sm text-danger">{err}</p>}

      <button
        type="button"
        onClick={send}
        disabled={!ready || busy}
        className={cn(
          'mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-semibold transition-colors',
          ready && !busy ? 'bg-accent text-white hover:bg-accent-hover' : 'bg-surface-muted text-foreground-subtle',
        )}
      >
        {busy ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiSend className="h-4 w-4" />}
        Submit answer
      </button>
    </Card>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">{children}</section>;
}
