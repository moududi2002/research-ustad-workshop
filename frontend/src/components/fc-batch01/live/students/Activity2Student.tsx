// src/components/fc-batch01/live/students/Activity2Student.tsx
'use client';

// Activity 2 on the phone: one FINER question at a time.
// Yes / No / Unsure for each letter → submit → wait for the reveal →
// see "your answer vs expected verdict" with the reason for each letter.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiCheckCircle, FiClock } from 'react-icons/fi';
import {
  FINER_CHOICES,
  FINER_KEYS,
  FINER_WORDS,
  type FinerChoice,
  type FinerItemView,
} from '@/data/fc-batch01/live/activity-types';
import { respondActivity, useActivityLive } from '@/lib/fc-batch01/activity-client';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from './StudentShell';
import { cn } from '@/lib/utils';

const COLORS: Record<FinerChoice, string> = { yes: '#0f766e', no: '#e11d48', unsure: '#d97706' };

export default function Activity2Student({ slug, heading }: { slug: string; heading: string }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, {
    enabled: Boolean(token),
    clientToken: token,
  });
  const accepting = useAccepting(view, offset.current);

  if (!view?.finer) {
    return (
      <StudentShell heading={heading} sub="Activity 02 · FINER Check">
        <Loading error={error} />
      </StudentShell>
    );
  }

  const items = view.finer.items;
  const item = items[view.currentIndex];

  return (
    <StudentShell heading={heading} sub="Activity 02 · FINER Check" offline={offline}>
      {view.status === 'idle' || !item ? (
        <Waiting text="Keep this page open. Your instructor will start FINER Check — questions arrive here one at a time." />
      ) : view.status === 'ended' ? (
        <div className="space-y-4">
          <Card>
            <div className="py-2 text-center">
              <FiCheckCircle className="mx-auto h-10 w-10 text-accent" />
              <h1 className="mt-3 font-serif text-2xl">FINER Check complete</h1>
              <p className="mt-1 text-sm text-foreground-muted">Use FINER on your own research questions too.</p>
            </div>
          </Card>
          {items.filter((it) => it.reveal).map((it, i) => (
            <Verdict key={it.id} n={i + 1} item={it} mine={mine[it.id]} />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-1.5">
              {items.map((q, i) => (
                <span
                  key={q.id}
                  className={cn('h-1.5 w-10 rounded-full', i < view.currentIndex ? 'bg-accent/50' : i === view.currentIndex ? 'bg-accent' : 'bg-border')}
                />
              ))}
            </div>
            <span className="text-xs font-medium text-foreground-subtle">
              Question {String(view.currentIndex + 1).padStart(2, '0')} of {String(items.length).padStart(2, '0')}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={item.id + (mine[item.id] ? '-done' : '') + (item.reveal ? '-rev' : '')}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              {item.reveal ? (
                <Verdict n={view.currentIndex + 1} item={item} mine={mine[item.id]} />
              ) : mine[item.id] ? (
                <Card>
                  <p className="flex items-center gap-2 font-semibold text-accent">
                    <FiCheckCircle className="h-5 w-5" /> Response submitted
                  </p>
                  <p className="mt-2 text-sm text-foreground-muted">
                    Waiting for your instructor to reveal the expected verdict…
                  </p>
                  <MiniTable item={item} mine={mine[item.id]} />
                </Card>
              ) : (
                <AnswerForm
                  key={item.id}
                  slug={slug}
                  token={token}
                  item={item}
                  accepting={accepting}
                  endsAt={view.windowEndsAt}
                  offsetMs={offset.current}
                  onDone={(p, v) => recordMine(item.id, p, v)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </StudentShell>
  );
}

function AnswerForm({
  slug,
  token,
  item,
  accepting,
  endsAt,
  offsetMs,
  onDone,
}: {
  slug: string;
  token: string;
  item: FinerItemView;
  accepting: boolean;
  endsAt: string | null;
  offsetMs: number;
  onDone: (payload: Record<string, string>, v?: Parameters<ReturnType<typeof useActivityLive>['recordMine']>[2]) => void;
}) {
  const [ans, setAns] = useState<Record<string, FinerChoice>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ready = FINER_KEYS.every((k) => ans[k]);

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      const v = await respondActivity(slug, { itemId: item.id, clientToken: token, payload: ans });
      onDone(ans, v);
    } catch (e) {
      if ((e as { status?: number }).status === 409) onDone(ans);
      else setErr(e instanceof Error ? e.message : 'Could not submit');
    } finally {
      setBusy(false);
    }
  };

  if (!accepting) {
    return (
      <Card>
        <p className="flex items-center gap-2 font-semibold text-danger">
          <FiClock className="h-5 w-5" /> Time’s up for this question
        </p>
        <p className="mt-1 text-sm text-foreground-muted">Watch the screen — the next question will appear here.</p>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">FINER Check</p>
        <Countdown endsAt={endsAt} offsetMs={offsetMs} active />
      </div>
      <h1 className="mt-1.5 font-serif text-xl leading-snug">{item.question}</h1>

      <div className="mt-5 space-y-3">
        {FINER_KEYS.map((k) => (
          <div key={k} className="rounded-xl border border-border bg-background p-3">
            <p className="flex items-center gap-2 text-[14px] font-semibold">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent font-serif text-[13px] font-bold text-white">{k}</span>
              {FINER_WORDS[k]}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {FINER_CHOICES.map((c) => {
                const on = ans[k] === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setAns((a) => ({ ...a, [k]: c.id }))}
                    aria-pressed={on}
                    className={cn(
                      'rounded-lg border-2 py-2 text-[13.5px] font-semibold transition-all active:scale-[0.97]',
                      on ? 'text-white shadow' : 'border-border! bg-surface text-foreground-muted',
                    )}
                    style={on ? { background: COLORS[c.id], borderColor: COLORS[c.id] } : undefined}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {err && <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      <div className="mt-5">
        <SubmitButton ready={ready} busy={busy} onClick={send}>
          {ready ? 'Submit my response' : `Choose all five (${Object.keys(ans).length}/5)`}
        </SubmitButton>
      </div>
    </Card>
  );
}

function MiniTable({ item, mine }: { item: FinerItemView; mine?: Record<string, string> }) {
  return (
    <div className="mt-3 flex gap-1.5">
      {FINER_KEYS.map((k) => (
        <span
          key={k}
          className="flex flex-1 flex-col items-center rounded-lg border border-border py-1.5 text-[11px] font-semibold"
          style={mine?.[k] ? { color: COLORS[mine[k] as FinerChoice] } : undefined}
        >
          <span className="font-serif text-[15px] font-bold text-foreground">{k}</span>
          {mine?.[k] ?? '—'}
        </span>
      ))}
      <span className="sr-only">{item.question}</span>
    </div>
  );
}

function Verdict({ n, item, mine }: { n: number; item: FinerItemView; mine?: Record<string, string> }) {
  if (!item.reveal) return null;
  return (
    <Card>
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">FINER Verdict · Q{n}</p>
        <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-accent">Answer revealed</span>
      </div>
      <p className="mt-2 font-serif text-[16px] leading-snug">{item.question}</p>
      <table className="mt-3 w-full text-[13px]">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-foreground-subtle">
            <th className="pb-1.5 font-semibold">Criteria</th>
            <th className="pb-1.5 font-semibold">Your answer</th>
            <th className="pb-1.5 text-right font-semibold">Expected</th>
          </tr>
        </thead>
        <tbody>
          {FINER_KEYS.map((k) => {
            const e = item.reveal!.expected[k];
            const m = mine?.[k];
            const agree = m ? (e.pass ? m === 'yes' : m === 'no') : false;
            return (
              <tr key={k} className="border-t border-border align-top">
                <td className="py-2 pr-2 font-semibold">{FINER_WORDS[k]}</td>
                <td className="py-2 pr-2 capitalize" style={m ? { color: COLORS[m as FinerChoice] } : undefined}>
                  {m ?? '—'} {m && (agree ? '✓' : '')}
                </td>
                <td className="py-2 text-right">
                  <span className={cn('rounded-full px-2 py-0.5 text-[11.5px] font-bold', e.pass ? 'bg-accent-soft text-accent' : 'bg-danger/10 text-danger')}>
                    {e.pass ? 'Pass' : 'Fail'}
                    {e.depends ? '*' : ''}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-foreground-subtle">* Depends on the exact research plan and conditions.</p>

      <div className="mt-4 rounded-xl bg-background p-3">
        <p className="text-[12px] font-bold uppercase tracking-wider text-foreground-subtle">Why?</p>
        <ul className="mt-1.5 space-y-1.5 text-[13px] leading-snug">
          {FINER_KEYS.map((k) => (
            <li key={k}>
              <strong>{k} — </strong>
              {item.reveal!.expected[k].why}
            </li>
          ))}
        </ul>
        <p className="mt-2 border-t border-border pt-2 text-[13px] font-medium">{item.reveal.verdict}</p>
      </div>
    </Card>
  );
}
