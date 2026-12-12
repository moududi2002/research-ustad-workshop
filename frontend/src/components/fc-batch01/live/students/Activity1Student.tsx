// src/components/fc-batch01/live/students/Activity1Student.tsx
'use client';

// Activity 1 on the phone: all six questions at once. After submitting,
// each question shows the class poll; revealed ones show the answer.

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiCheckCircle, FiSearch, FiXCircle, FiZap } from 'react-icons/fi';
import { respondActivity, useActivityLive } from '@/lib/fc-batch01/activity-client';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from './StudentShell';
import { cn } from '@/lib/utils';

const ICON = { search: FiSearch, research: FiZap } as Record<string, typeof FiSearch>;
const COLOR: Record<string, string> = { search: '#d97706', research: '#0f766e' };

export default function Activity1Student({ slug, heading }: { slug: string; heading: string }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, {
    enabled: Boolean(token),
    clientToken: token,
  });
  const accepting = useAccepting(view, offset.current);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!view?.quiz) {
    return (
      <StudentShell heading={heading} sub="Activity 01 · Search or Research?">
        <Loading error={error} />
      </StudentShell>
    );
  }

  const { options, items } = view.quiz;
  const submitted = mine._all;
  const all = items.every((it) => answers[it.id]);
  const revealedCount = items.filter((it) => it.answer).length;
  const score = submitted ? items.filter((it) => it.answer && submitted[it.id] === it.answer).length : 0;

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      const v = await respondActivity(slug, { itemId: '_all', clientToken: token, payload: answers });
      recordMine('_all', answers, v);
    } catch (e) {
      if ((e as { status?: number }).status === 409) recordMine('_all', answers);
      else setErr(e instanceof Error ? e.message : 'Could not submit');
    } finally {
      setBusy(false);
    }
  };

  return (
    <StudentShell heading={heading} sub="Activity 01 · Search or Research?" offline={offline}>
      {view.status === 'idle' ? (
        <Waiting text="Keep this page open. The six questions appear as soon as your instructor starts the activity." />
      ) : (
        <div className="space-y-4">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="font-serif text-xl leading-snug">Search or Research?</h1>
                <p className="mt-1 text-sm text-foreground-muted">
                  {submitted
                    ? revealedCount
                      ? `Answers revealed: ${revealedCount}/6 · you got ${score} right so far`
                      : 'Submitted ✓ — answers will be revealed by your instructor.'
                    : 'Can the answer be looked up — or does it need a study?'}
                </p>
              </div>
              {!submitted && <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />}
            </div>
            {!submitted && (
              <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] text-foreground-muted">
                {options.map((o) => {
                  const I = ICON[o.id] ?? FiSearch;
                  return (
                    <p key={o.id} className="flex items-start gap-1.5">
                      <I className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: COLOR[o.id] }} />
                      <span>
                        <strong className="text-foreground">{o.label}</strong> — {o.hint}
                      </span>
                    </p>
                  );
                })}
              </div>
            )}
          </Card>

          {items.map((it, i) => {
            const my = submitted?.[it.id];
            const right = it.answer && my === it.answer;
            return (
              <Card key={it.id} className={cn(it.answer && (right ? 'border-accent/50!' : 'border-danger/40!'))}>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">Question {i + 1}</p>
                <p className="mt-1 text-[15px] font-semibold leading-snug">{it.text}</p>

                {!submitted ? (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {options.map((o) => {
                      const on = answers[it.id] === o.id;
                      const I = ICON[o.id] ?? FiSearch;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          disabled={!accepting}
                          onClick={() => setAnswers((a) => ({ ...a, [it.id]: o.id }))}
                          aria-pressed={on}
                          className={cn(
                            'flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-[14px] font-semibold transition-all active:scale-[0.98] disabled:opacity-50',
                            on ? 'text-white shadow-md' : 'border-border! bg-background text-foreground',
                          )}
                          style={on ? { background: COLOR[o.id], borderColor: COLOR[o.id] } : undefined}
                        >
                          <I className="h-4 w-4" /> {o.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-3 space-y-1.5">
                    {options.map((o) => {
                      const pct = it.percents[o.id] ?? 0;
                      return (
                        <div key={o.id} className="flex items-center gap-2 text-[12.5px]">
                          <span className="flex w-[104px] items-center gap-1 font-medium">
                            {o.label}
                            {my === o.id && (
                              <span className="rounded-full bg-foreground/10 px-1.5 text-[10px] font-bold uppercase text-foreground-muted">you</span>
                            )}
                          </span>
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                            <motion.div
                              className="h-full rounded-full"
                              style={{ background: COLOR[o.id] }}
                              initial={false}
                              animate={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-9 text-right font-mono font-semibold" style={{ color: COLOR[o.id] }}>
                            {pct}%
                          </span>
                        </div>
                      );
                    })}
                    {it.answer && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn('mt-2 rounded-xl px-3 py-2 text-[13px]', right ? 'bg-accent-soft' : 'bg-danger/5')}
                      >
                        <p className="flex items-center gap-1.5 font-bold">
                          {right ? <FiCheckCircle className="h-4 w-4 text-accent" /> : <FiXCircle className="h-4 w-4 text-danger" />}
                          Correct answer: {options.find((o) => o.id === it.answer)?.label}
                        </p>
                        <p className="mt-0.5 text-foreground-muted">{it.why}</p>
                      </motion.div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}

          {!submitted && (
            <div className="sticky bottom-3">
              {err && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
              <SubmitButton ready={all && accepting} busy={busy} onClick={send}>
                {accepting
                  ? all
                    ? 'Submit my answers'
                    : `Answer all six (${Object.keys(answers).length}/6)`
                  : view.status === 'ended'
                    ? 'Activity finished'
                    : 'Time’s up'}
              </SubmitButton>
            </div>
          )}
        </div>
      )}
    </StudentShell>
  );
}
