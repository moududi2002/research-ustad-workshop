// src/components/fc-batch01/admin/IcebreakerAdmin.tsx
'use client';

// Admin control room for the Batch-01 live ice-breaker.
// Start / next / timer / close / end / reset, with live counts.

import Link from 'next/link';
import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  FiAlertCircle,
  FiCheck,
  FiChevronRight,
  FiClock,
  FiExternalLink,
  FiEye,
  FiEyeOff,
  FiPlay,
  FiRefreshCw,
  FiSquare,
  FiStopCircle,
} from 'react-icons/fi';
import type { IcebreakerAdminView } from '@/data/fc-batch01/live/types';
import { adminAction, adminSetHidden, clockOffset } from '@/lib/fc-batch01/icebreaker-client';
import { useIcebreakerAdmin, useOrigin, useSecondsLeft } from '@/lib/fc-batch01/useIcebreaker';
import QuestionResultView from '../live/QuestionResult';
import { LIVE_COLORS } from '../live/LiveVisuals';
import { cn } from '@/lib/utils';

const PRESETS = [30, 60, 90, 120, 180, 300];

export default function IcebreakerAdmin({
  slug,
  title,
  slideHref,
  joinPath,
  heading = 'Research Foundation Course · Batch 01',
}: {
  slug: string;
  title: string;
  slideHref: string;
  joinPath: string;
  /** course · batch line above the title */
  heading?: string;
}) {
  const origin = useOrigin();
  const joinUrl = origin ? `${origin}${joinPath}` : joinPath;
  const { view, setView, denied, error, setError } = useIcebreakerAdmin(slug);
  const [duration, setDuration] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const dur = duration ?? view?.durationSec ?? 60;
  const offset = view ? clockOffset(view) : 0;
  const secs = useSecondsLeft(view?.questionEndsAt, offset, view?.status === 'live');

  const run = async (name: string, fn: () => Promise<IcebreakerAdminView>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(name);
    setError(null);
    try {
      setView(await fn());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  };

  if (denied) {
    return (
      <Box>
        <p className="text-sm text-danger">Your admin session has expired. Please log in again.</p>
      </Box>
    );
  }

  const status = view?.status ?? 'idle';
  const current = view?.currentIndex ?? -1;
  const total = view?.questions.length ?? 0;
  const q = view && current >= 0 ? view.questions[current] : undefined;
  const accepting = status === 'live' && (secs ?? 0) > 0;

  return (
    <div className="space-y-5">
      {/* ---------- Header ---------- */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            {heading}
          </p>
          <h1 className="mt-1 font-serif text-2xl font-medium sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Students can answer only after you start. Counts are visible here only — the slide and
            phones show percentages.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={slideHref}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground-muted hover:border-accent! hover:text-accent"
          >
            <FiExternalLink className="h-3.5 w-3.5" /> Open slide
          </Link>
          <a
            href={joinPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground-muted hover:border-accent! hover:text-accent"
          >
            <FiExternalLink className="h-3.5 w-3.5" /> Student page
          </a>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-danger/30! bg-danger/5 px-4 py-3 text-sm text-danger">
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {/* ---------- Control card ---------- */}
      <Box>
        <div className="grid gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={status} accepting={accepting} />
              {status === 'live' && q && (
                <span className="text-sm text-foreground-muted">
                  Question {current + 1} of {total}: <strong className="text-foreground">{q.label}</strong>
                </span>
              )}
              {status === 'live' && (
                <span
                  className={cn(
                    'ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-sm font-bold tabular-nums',
                    accepting ? 'bg-highlight/10 text-highlight' : 'bg-danger/10 text-danger',
                  )}
                >
                  <FiClock className="h-3.5 w-3.5" />
                  {accepting ? `${Math.floor((secs ?? 0) / 60)}:${String((secs ?? 0) % 60).padStart(2, '0')}` : 'Closed'}
                </span>
              )}
            </div>

            {/* timer */}
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground-subtle">
                Answer time per question
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setDuration(p)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-xs font-semibold',
                      dur === p ? 'border-accent! bg-accent text-white' : 'border-border bg-background text-foreground-muted hover:border-accent!',
                    )}
                  >
                    {p < 60 ? `${p}s` : `${p / 60} min`}
                  </button>
                ))}
                <label className="ml-1 flex items-center gap-1.5 text-xs text-foreground-muted">
                  <input
                    type="number"
                    min={10}
                    max={900}
                    value={dur}
                    onChange={(e) => setDuration(Math.max(10, Math.min(900, Number(e.target.value) || 10)))}
                    className="w-20 rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
                  />
                  sec
                </label>
              </div>
            </div>

            {/* actions */}
            <div className="mt-5 flex flex-wrap gap-2">
              {status !== 'live' ? (
                <Action
                  primary
                  icon={<FiPlay />}
                  busy={busy === 'start'}
                  onClick={() => run('start', () => adminAction(slug, status === 'ended' ? 'goto' : 'start', status === 'ended' ? { index: 0 } : { durationSec: dur }))}
                >
                  {status === 'ended' ? 'Restart from question 1' : 'Start responses'}
                </Action>
              ) : (
                <Action
                  primary
                  icon={current >= total - 1 ? <FiCheck /> : <FiChevronRight />}
                  busy={busy === 'next'}
                  onClick={() => run('next', () => adminAction(slug, 'next'))}
                >
                  {current >= total - 1 ? 'Finish' : 'Next question'}
                </Action>
              )}
              <Action
                icon={<FiClock />}
                busy={busy === 'timer'}
                disabled={status !== 'live'}
                onClick={() => run('timer', () => adminAction(slug, 'timer', { durationSec: dur }))}
              >
                Restart timer ({dur}s)
              </Action>
              <Action
                icon={<FiStopCircle />}
                busy={busy === 'close'}
                disabled={!accepting}
                onClick={() => run('close', () => adminAction(slug, 'close'))}
              >
                Stop answers now
              </Action>
              <Action
                icon={<FiSquare />}
                busy={busy === 'end'}
                disabled={status !== 'live'}
                onClick={() => run('end', () => adminAction(slug, 'end'))}
              >
                End
              </Action>
              <Action
                danger
                icon={<FiRefreshCw />}
                busy={busy === 'reset'}
                onClick={() =>
                  run('reset', () => adminAction(slug, 'reset'), 'Delete ALL answers and reset the ice-breaker?')
                }
              >
                Reset
              </Action>
            </div>

            {view && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-foreground-subtle">
                Jump to:
                {view.questions.map((qq, i) => (
                  <button
                    key={qq.id}
                    type="button"
                    onClick={() => run(`goto-${i}`, () => adminAction(slug, 'goto', { index: i }))}
                    className={cn(
                      'rounded-full border px-2.5 py-1 font-medium',
                      status === 'live' && i === current ? 'border-accent! text-accent' : 'border-border hover:border-accent!',
                    )}
                  >
                    Q{i + 1} · {qq.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* QR */}
          <div className="flex flex-col items-center gap-2">
            <div className="rounded-xl bg-white p-2.5">
              <QRCodeSVG value={joinUrl} size={132} marginSize={0} />
            </div>
            <p className="max-w-[160px] break-all text-center font-mono text-[10.5px] text-foreground-subtle">
              {joinUrl.replace(/^https?:\/\//, '')}
            </p>
          </div>
        </div>
      </Box>

      {/* ---------- Live results with counts ---------- */}
      {view &&
        view.questions.map((qq, i) => {
          const totalAns = view.admin.totals[qq.id] ?? 0;
          const opened = status === 'ended' || (status === 'live' && i <= current);
          return (
            <Box key={qq.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-lg">
                  Q{i + 1} · {qq.label}
                </h2>
                <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent">
                  {totalAns} {totalAns === 1 ? 'response' : 'responses'}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-foreground-muted">{qq.prompt}</p>

              {qq.type === 'single' ? (
                <table className="mt-4 w-full text-sm">
                  <tbody>
                    {(qq.options ?? []).map((o, oi) => {
                      const c = view.admin.counts[qq.id]?.[o.id] ?? 0;
                      const pct = percentsFor(qq.options ?? [], view.admin.counts[qq.id] ?? {})[o.id];
                      return (
                        <tr key={o.id} className="border-t border-border">
                          <td className="py-2 pr-3">
                            <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: LIVE_COLORS[oi % LIVE_COLORS.length] }} />
                            {o.label}
                          </td>
                          <td className="w-1/3 py-2">
                            <div className="h-2 rounded-full bg-surface-muted">
                              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: LIVE_COLORS[oi % LIVE_COLORS.length] }} />
                            </div>
                          </td>
                          <td className="w-14 py-2 text-right font-mono font-semibold tabular-nums">{c}</td>
                          <td className="w-14 py-2 text-right font-mono text-foreground-subtle tabular-nums">{pct}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                      Word cloud {opened ? '' : '(not opened yet)'}
                    </p>
                    <QuestionResultView question={qq} result={view.results[qq.id]} size="sm" />
                    {(view.admin.wordCounts[qq.id] ?? []).length > 0 && (
                      <p className="mt-2 text-[11px] text-foreground-subtle">
                        Top words:{' '}
                        {view.admin.wordCounts[qq.id]
                          .slice(0, 8)
                          .map((w) => `${w.text} (${w.count})`)
                          .join(', ')}
                      </p>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto rounded-xl border border-border">
                    {(view.admin.texts[qq.id] ?? []).length === 0 ? (
                      <p className="p-4 text-sm text-foreground-subtle">No answers yet.</p>
                    ) : (
                      <ul>
                        {[...view.admin.texts[qq.id]].reverse().map((t) => (
                          <li key={t.id} className="flex items-start gap-3 border-b border-border px-3 py-2.5 text-sm last:border-b-0">
                            <span className={cn('flex-1', t.hidden && 'text-foreground-subtle line-through')}>{t.text}</span>
                            <button
                              type="button"
                              onClick={() => run(`hide-${t.id}`, () => adminSetHidden(slug, t.id, !t.hidden))}
                              title={t.hidden ? 'Show in word cloud' : 'Hide from word cloud'}
                              className="rounded-full p-1.5 text-foreground-subtle hover:bg-surface-muted hover:text-foreground"
                            >
                              {t.hidden ? <FiEye className="h-4 w-4" /> : <FiEyeOff className="h-4 w-4" />}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </Box>
          );
        })}

      {!view && !error && (
        <Box>
          <p className="flex items-center gap-2 text-sm text-foreground-muted">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-accent" />
            Loading…
          </p>
        </Box>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** Same largest-remainder rounding as the server, so numbers match the slide. */
function percentsFor(options: { id: string }[], counts: Record<string, number>) {
  const total = options.reduce((s, o) => s + (counts[o.id] ?? 0), 0);
  const out: Record<string, number> = {};
  if (!total) {
    options.forEach((o) => (out[o.id] = 0));
    return out;
  }
  const raw = options.map((o) => {
    const exact = ((counts[o.id] ?? 0) * 100) / total;
    return { id: o.id, floor: Math.floor(exact), rem: exact - Math.floor(exact) };
  });
  let left = 100 - raw.reduce((s, r) => s + r.floor, 0);
  raw.forEach((r) => (out[r.id] = r.floor));
  [...raw].sort((a, b) => b.rem - a.rem).forEach((r) => {
    if (left > 0) {
      out[r.id] += 1;
      left -= 1;
    }
  });
  return out;
}

function Box({ children }: { children: React.ReactNode }) {
  return <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">{children}</section>;
}

function StatusBadge({ status, accepting }: { status: string; accepting: boolean }) {
  const map: Record<string, [string, string]> = {
    idle: ['Not started', 'bg-surface-muted text-foreground-subtle'],
    ended: ['Finished', 'bg-accent-soft text-accent'],
    live: accepting ? ['Live · accepting answers', 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'] : ['Live · answers closed', 'bg-danger/10 text-danger'],
  };
  const [label, cls] = map[status] ?? map.idle;
  return <span className={cn('rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider', cls)}>{label}</span>;
}

function Action({
  children,
  icon,
  onClick,
  busy,
  disabled,
  primary,
  danger,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  onClick: () => void;
  busy?: boolean;
  disabled?: boolean;
  primary?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:h-4 [&_svg]:w-4',
        primary
          ? 'bg-accent text-white hover:bg-accent-hover'
          : danger
            ? 'border border-danger/40! text-danger hover:bg-danger/5'
            : 'border border-border bg-background text-foreground-muted hover:border-accent! hover:text-accent',
      )}
    >
      {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : icon}
      {children}
    </button>
  );
}
