// src/components/fc-batch01/admin/ActivityAdmin.tsx
'use client';

// Admin control for one live activity (quiz / FINER / goal cards / gap matrix).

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
import {
  FINER_KEYS,
  FINER_WORDS,
  type ActivityAdminView,
} from '@/data/fc-batch01/live/activity-types';
import { activityAdmin, activitySetHidden, useActivityAdmin } from '@/lib/fc-batch01/activity-client';
import { useOrigin, useSecondsLeft } from '@/lib/fc-batch01/useIcebreaker';
import { clockOffset } from '@/lib/fc-batch01/icebreaker-client';
import { cn } from '@/lib/utils';
import { ActivitySettingsBox, SurveyResultsBox } from './ActivitySettingsBox';

const PRESETS = [60, 120, 180, 300, 600];

export default function ActivityAdmin({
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
  const { view, setView, denied, error, setError } = useActivityAdmin(slug);
  const [duration, setDuration] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const dur = duration ?? view?.durationSec ?? 120;
  const offset = view ? clockOffset(view) : 0;
  const secs = useSecondsLeft(view?.windowEndsAt, offset, view?.status === 'live');

  const run = async (name: string, fn: () => Promise<ActivityAdminView>, confirmText?: string) => {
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

  if (denied) return <Box><p className="text-sm text-danger">Your admin session has expired. Please log in again.</p></Box>;

  const status = view?.status ?? 'idle';
  const accepting = status === 'live' && (secs ?? 0) > 0;
  const isFiner = view?.kind === 'finer' || view?.kind === 'speed-quiz' || view?.kind === 'design-swap';
  const finerItems: unknown[] =
    view?.kind === 'design-swap' ? [0, 1] : (view?.finer?.items ?? view?.speed?.items ?? []);
  const isSwap = view?.kind === 'design-swap';
  const current = view?.currentIndex ?? -1;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{heading}</p>
          <h1 className="mt-1 font-serif text-2xl font-medium sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-foreground-muted">Students can answer only after you start.</p>
        </div>
        <div className="flex gap-2">
          <LinkBtn href={slideHref}>Open slide</LinkBtn>
          <LinkBtn href={joinPath}>Student page</LinkBtn>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-danger/30! bg-danger/5 px-4 py-3 text-sm text-danger">
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <Box>
        <div className="grid gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={status} accepting={accepting} />
              {isFiner && status === 'live' && (
                <span className="text-sm text-foreground-muted">
                  {isSwap ? (current === 0 ? 'Phase 1 · groups design' : 'Phase 2 · swap & review') : `Question ${current + 1} of ${finerItems.length}`}
                </span>
              )}
              {status === 'live' && (
                <span className={cn('ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-sm font-bold', accepting ? 'bg-highlight/10 text-highlight' : 'bg-danger/10 text-danger')}>
                  <FiClock className="h-3.5 w-3.5" />
                  {accepting ? `${Math.floor((secs ?? 0) / 60)}:${String((secs ?? 0) % 60).padStart(2, '0')}` : 'Closed'}
                </span>
              )}
            </div>

            {view && (
              <div className="mt-4 grid max-w-md grid-cols-3 gap-2">
                <Stat label="Joined" value={view.stats.joined} />
                <Stat label="Submitted" value={view.stats.submitted} />
                <Stat label="Pending" value={view.stats.pending} />
              </div>
            )}

            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-foreground-subtle">
              Answer time {isFiner ? 'per question' : ''}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setDuration(p)}
                  className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold', dur === p ? 'border-accent! bg-accent text-white' : 'border-border bg-background text-foreground-muted hover:border-accent!')}
                >
                  {p / 60} min
                </button>
              ))}
              <label className="ml-1 flex items-center gap-1.5 text-xs text-foreground-muted">
                <input
                  type="number"
                  min={10}
                  max={1800}
                  value={dur}
                  onChange={(e) => setDuration(Math.max(10, Math.min(1800, Number(e.target.value) || 10)))}
                  className="w-20 rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
                />
                sec
              </label>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {status !== 'live' ? (
                <Action primary icon={<FiPlay />} busy={busy === 'start'} disabled={view?.settings?.enabled === false} onClick={() => run('start', () => activityAdmin(slug, status === 'ended' ? 'goto' : 'start', status === 'ended' ? { index: 0 } : { durationSec: dur }))}>
                  {status === 'ended' ? 'Re-open' : 'Start activity'}
                </Action>
              ) : isFiner ? (
                <Action primary icon={current >= finerItems.length - 1 ? <FiCheck /> : <FiChevronRight />} busy={busy === 'next'} onClick={() => run('next', () => activityAdmin(slug, 'next'))}>
                  {current >= finerItems.length - 1 ? 'Finish' : isSwap ? 'Start swap & review' : 'Next question'}
                </Action>
              ) : null}
              <Action icon={<FiClock />} busy={busy === 'timer'} disabled={status !== 'live'} onClick={() => run('timer', () => activityAdmin(slug, 'timer', { durationSec: dur }))}>
                Restart timer ({dur}s)
              </Action>
              <Action icon={<FiStopCircle />} busy={busy === 'close'} disabled={!accepting} onClick={() => run('close', () => activityAdmin(slug, 'close'))}>
                Stop answers now
              </Action>
              <Action icon={<FiSquare />} busy={busy === 'end'} disabled={status !== 'live'} onClick={() => run('end', () => activityAdmin(slug, 'end'))}>
                End
              </Action>
              {(view?.kind === 'quiz' || view?.kind === 'finer' || view?.kind === 'speed-quiz' || view?.kind === 'flaw-spot') && (
                <Action icon={<FiEye />} busy={busy === 'revall'} onClick={() => run('revall', () => activityAdmin(slug, 'reveal', { all: true, revealed: true }))}>
                  Reveal all answers
                </Action>
              )}
              {view?.kind === 'gap-matrix' && (
                <Action icon={<FiEye />} busy={busy === 'key'} onClick={() => run('key', () => activityAdmin(slug, 'reveal', { itemId: '_key', revealed: !view.revealed.includes('_key') }))}>
                  {view.revealed.includes('_key') ? 'Hide answer key on phones' : 'Send answer key to phones'}
                </Action>
              )}
              {view?.admin.revealTargets && view.admin.revealTargets.length > 0 && (
                <>
                  {view.admin.revealTargets.length > 1 && (
                    <Action icon={<FiEye />} busy={busy === 'revall'} onClick={() => run('revall', () => activityAdmin(slug, 'reveal', { all: true, revealed: true }))}>
                      Reveal all
                    </Action>
                  )}
                  {view.admin.revealTargets.length === 1 &&
                    view.admin.revealTargets.map((t) => (
                      <Action key={t.id} icon={<FiEye />} busy={busy === `rt-${t.id}`} onClick={() => run(`rt-${t.id}`, () => activityAdmin(slug, 'reveal', { itemId: t.id, revealed: !view.revealed.includes(t.id) }))}>
                        {view.revealed.includes(t.id) ? `Hide: ${t.label}` : `Show: ${t.label}`}
                      </Action>
                    ))}
                </>
              )}
              <Action danger icon={<FiRefreshCw />} busy={busy === 'reset'} onClick={() => run('reset', () => activityAdmin(slug, 'reset'), 'Delete ALL responses and reset this activity?')}>
                Reset
              </Action>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="rounded-xl bg-white p-2.5">
              <QRCodeSVG value={joinUrl} size={132} marginSize={0} />
            </div>
            <p className="max-w-[160px] break-all text-center font-mono text-[10.5px] text-foreground-subtle">{joinUrl.replace(/^https?:\/\//, '')}</p>
          </div>
        </div>
      </Box>

      {view?.settings && (
        <ActivitySettingsBox
          view={view}
          busy={busy === 'settings'}
          onChange={(patch) => void run('settings', () => activityAdmin(slug, 'settings', { ...patch }))}
        />
      )}

      {/* ---------------- results ---------------- */}
      {view?.kind === 'survey' && <SurveyResultsBox view={view} />}
      {view?.quiz && (
        <Box>
          <h2 className="font-serif text-lg">Answers per question</h2>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-foreground-subtle">
                <th className="pb-2">Question</th>
                {view.quiz.options.map((o) => (
                  <th key={o.id} className="pb-2 text-right">{o.label}</th>
                ))}
                <th className="pb-2 text-right">Reveal</th>
              </tr>
            </thead>
            <tbody>
              {view.quiz.items.map((it, i) => {
                const c = view.admin.quizCounts?.[it.id] ?? {};
                const isRev = view.revealed.includes(it.id);
                return (
                  <tr key={it.id} className="border-t border-border align-top">
                    <td className="py-2.5 pr-3">
                      <span className="mr-1 font-mono text-xs text-foreground-subtle">Q{i + 1}</span> {it.text}
                    </td>
                    {view.quiz!.options.map((o) => (
                      <td key={o.id} className="py-2.5 text-right font-mono tabular-nums">
                        {c[o.id] ?? 0} <span className="text-foreground-subtle">({it.percents[o.id] ?? 0}%)</span>
                      </td>
                    ))}
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => run(`rev-${it.id}`, () => activityAdmin(slug, 'reveal', { itemId: it.id, revealed: !isRev }))}
                        className={cn('rounded-full border px-2.5 py-1 text-xs font-semibold', isRev ? 'border-accent! bg-accent-soft text-accent' : 'border-border text-foreground-muted')}
                      >
                        {isRev ? 'Revealed' : 'Reveal'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Box>
      )}

      {view?.finer &&
        view.finer.items.map((it, i) => {
          const isRev = view.revealed.includes(it.id);
          return (
            <Box key={it.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="font-serif text-lg">
                  Q{i + 1} · {it.question}
                </h2>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent">{it.submitted} submitted</span>
                  <button type="button" onClick={() => run(`goto-${i}`, () => activityAdmin(slug, 'goto', { index: i }))} className="rounded-full border border-border px-3 py-1 text-xs font-semibold hover:border-accent!">
                    {status === 'live' && i === current ? 'Live now' : 'Open this'}
                  </button>
                  <button type="button" onClick={() => run(`rev-${it.id}`, () => activityAdmin(slug, 'reveal', { itemId: it.id, revealed: !isRev }))} className={cn('rounded-full border px-3 py-1 text-xs font-semibold', isRev ? 'border-accent! bg-accent-soft text-accent' : 'border-border')}>
                    {isRev ? 'Revealed' : 'Reveal'}
                  </button>
                </div>
              </div>
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-foreground-subtle">
                    <th className="pb-2">Criteria</th>
                    <th className="pb-2 text-right">Yes</th>
                    <th className="pb-2 text-right">No</th>
                    <th className="pb-2 text-right">Unsure</th>
                  </tr>
                </thead>
                <tbody>
                  {FINER_KEYS.map((k) => (
                    <tr key={k} className="border-t border-border">
                      <td className="py-2">{FINER_WORDS[k]}</td>
                      <td className="py-2 text-right font-mono">{it.tally[k].yes}</td>
                      <td className="py-2 text-right font-mono">{it.tally[k].no}</td>
                      <td className="py-2 text-right font-mono">{it.tally[k].unsure}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
          );
        })}

      {view?.admin.leaderboard && (
        <Box>
          <h2 className="font-serif text-lg">Leaderboard · {view.admin.leaderboard.length} players</h2>
          <p className="text-xs text-foreground-subtle">Points count only after you reveal a question’s answer.</p>
          <ol className="mt-3 space-y-1 text-sm">
            {view.admin.leaderboard.map((r) => (
              <li key={`${r.rank}-${r.name}`} className="flex justify-between border-b border-border py-1.5">
                <span>
                  <span className="mr-2 font-mono text-foreground-subtle">{r.rank}.</span>
                  {r.name}
                </span>
                <span className="font-mono font-semibold">{r.score}</span>
              </li>
            ))}
          </ol>
        </Box>
      )}

      {view?.spot && (
        <Box>
          <h2 className="font-serif text-lg">Flagged lines · {view.spot.submissions} submissions</h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            {view.spot.lines.map((l, i) => (
              <li key={l.id} className="flex items-center gap-3 border-b border-border py-1.5">
                <span className="font-mono text-xs text-foreground-subtle">Q{i + 1}</span>
                <span className="flex-1">{l.text}</span>
                <span className="font-mono font-semibold">{l.flagged}%</span>
                <button
                  type="button"
                  onClick={() => run(`rev-${l.id}`, () => activityAdmin(slug, 'reveal', { itemId: l.id, revealed: !view.revealed.includes(l.id) }))}
                  className={cn('rounded-full border px-2.5 py-1 text-xs font-semibold', view.revealed.includes(l.id) ? 'border-accent! bg-accent-soft text-accent' : 'border-border')}
                >
                  {view.revealed.includes(l.id) ? 'Revealed' : 'Reveal'}
                </button>
              </li>
            ))}
          </ul>
        </Box>
      )}

      {view?.admin.cards && (
        <Box>
          <h2 className="font-serif text-lg">
            {view.kind === 'gap-matrix' ? 'Group analyses' : view.kind === 'design-swap' ? 'Group designs' : view.kind === 'experiment-builder' ? 'Group plans' : view.kind === 'group-form' ? 'Group workflows' : view.kind === 'card-wall' ? 'Cards from students' : 'Goal cards'} · {view.admin.cards.length}
          </h2>
          {view.admin.cards.length === 0 ? (
            <p className="mt-2 text-sm text-foreground-subtle">No cards yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {[...view.admin.cards].reverse().map((c) => (
                <li key={c.id} className="flex items-start gap-3 py-3 text-sm">
                  <div className={cn('flex-1', c.hidden && 'opacity-50 line-through')}>
                    <p className="font-semibold">{c.name || (view.kind === 'card-wall' ? 'No name' : '')}</p>
                    {view.kind === 'gap-matrix' ? (
                      <>
                        <p className="text-foreground-muted">
                          <b>Gap:</b> {c.values.gap}{' '}
                          <span className="font-mono text-xs text-accent">[{c.values.gap__ev}]</span>
                        </p>
                        <p className="text-xs text-foreground-subtle">
                          <b>Topic:</b> {c.values.topic}
                        </p>
                      </>
                    ) : view.kind === 'design-swap' ? (
                      <p className="text-foreground-muted">
                        Scenario {c.values.scenario} · {c.values.rq}
                      </p>
                    ) : view.kind === 'group-form' ? (
                      <p className="text-foreground-muted">{c.values.question}</p>
                    ) : view.kind === 'card-wall' ? (
                      Object.entries(c.values).map(([k, v]) => (
                        <p key={k} className="break-words text-foreground-muted">{v}</p>
                      ))
                    ) : (
                      <p className="text-foreground-muted">
                        {c.values.area} · {c.values.problem}
                      </p>
                    )}
                  </div>
                  {view.kind === 'gap-matrix' && (
                    <button
                      type="button"
                      onClick={() => run(`v-${c.id}`, () => activityAdmin(slug, 'reveal', { itemId: c.id, revealed: !c.verified }))}
                      className={cn('rounded-full border px-2.5 py-1 text-xs font-semibold', c.verified ? 'border-accent! bg-accent-soft text-accent' : 'border-border text-foreground-muted')}
                    >
                      {c.verified ? 'Evidence checked' : 'Mark evidence'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => run(`h-${c.id}`, () => activitySetHidden(slug, c.id, !c.hidden))}
                    title={c.hidden ? 'Show on the card table' : 'Hide from the card table'}
                    className="rounded-full p-1.5 text-foreground-subtle hover:bg-surface-muted hover:text-foreground"
                  >
                    {c.hidden ? <FiEye className="h-4 w-4" /> : <FiEyeOff className="h-4 w-4" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Box>
      )}
    </div>
  );
}

function Box({ children }: { children: React.ReactNode }) {
  return <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">{children}</section>;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-background px-3 py-2">
      <p className="font-serif text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">{label}</p>
    </div>
  );
}

function LinkBtn({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} target="_blank" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground-muted hover:border-accent! hover:text-accent">
      <FiExternalLink className="h-3.5 w-3.5" /> {children}
    </Link>
  );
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
        primary ? 'bg-accent text-white hover:bg-accent-hover' : danger ? 'border border-danger/40! text-danger hover:bg-danger/5' : 'border border-border bg-background text-foreground-muted hover:border-accent! hover:text-accent',
      )}
    >
      {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : icon}
      {children}
    </button>
  );
}
