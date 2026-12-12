// src/components/fc-batch01/live/students/class-03/FlawStudent.tsx
'use client';

// Activity 02 on the phone: tap every flawed question in the draft questionnaire.

import { useState } from 'react';
import { FiAlertTriangle, FiCheckCircle, FiFlag } from 'react-icons/fi';
import { respondActivity, useActivityLive } from '@/lib/fc-batch01/activity-client';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { cn } from '@/lib/utils';

const SUB = 'Activity 02 · Fix the Questionnaire';

export default function FlawStudent({ slug, heading }: { slug: string; heading: string }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });
  const accepting = useAccepting(view, offset.current);
  const [flags, setFlags] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!view?.spot) {
    return (
      <StudentShell heading={heading} sub={SUB}>
        <Loading error={error} />
      </StudentShell>
    );
  }
  const sent = mine._spot;
  const myFlags = sent ? (sent.flags ?? '').split(',').filter(Boolean) : flags;

  const send = async () => {
    setBusy(true);
    setErr(null);
    const payload = { flags: flags.join(',') };
    try {
      const v = await respondActivity(slug, { itemId: '_spot', clientToken: token, payload });
      recordMine('_spot', payload, v);
    } catch (e) {
      if ((e as { status?: number }).status === 409) recordMine('_spot', payload);
      else setErr(e instanceof Error ? e.message : 'Could not submit');
    } finally {
      setBusy(false);
    }
  };

  return (
    <StudentShell heading={heading} sub={SUB} offline={offline}>
      {view.status === 'idle' ? (
        <Waiting text="A draft questionnaire will appear here. Your job: find the badly written questions." />
      ) : (
        <div className="space-y-3">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="font-serif text-xl">Fix the Questionnaire</h1>
                <p className="mt-1 text-sm text-foreground-muted">
                  {sent ? 'Submitted ✓ — watch the heat map on the big screen.' : 'Tap every question you think is flawed (leading, double-barrelled, vague, loaded, inconsistent scale…). Some are fine!'}
                </p>
              </div>
              {!sent && <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />}
            </div>
          </Card>
          {view.spot.lines.map((l, i) => {
            const on = myFlags.includes(l.id);
            const rv = l.reveal;
            const correct = rv ? (rv.flaw !== null) === on : null;
            return (
              <button
                key={l.id}
                type="button"
                disabled={Boolean(sent) || !accepting}
                onClick={() => setFlags((f) => (f.includes(l.id) ? f.filter((x) => x !== l.id) : [...f, l.id]))}
                className={cn(
                  'block w-full rounded-2xl border-2 bg-surface p-4 text-left shadow-sm transition-colors',
                  on ? 'border-danger! bg-danger/[0.05]' : 'border-border!',
                  correct === true && 'ring-2 ring-accent/40',
                  correct === false && 'ring-2 ring-highlight/50',
                )}
              >
                <span className="flex items-start gap-2">
                  <span className="font-mono text-xs font-bold text-foreground-subtle">Q{i + 1}</span>
                  <span className="flex-1 text-[14.5px] leading-snug">{l.text}</span>
                  {on && <FiFlag className="h-4 w-4 shrink-0 text-danger" />}
                </span>
                {sent && <span className="mt-1.5 block text-[11.5px] text-foreground-subtle">{l.flagged}% of the class flagged this</span>}
                {rv && (
                  <span className={cn('mt-2 flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px]', rv.flaw ? 'bg-danger/10' : 'bg-accent-soft')}>
                    {rv.flaw ? <FiAlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" /> : <FiCheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />}
                    <span>
                      <b>{rv.flaw ?? 'Fine'}</b> — {rv.why} {correct ? '✓ you got it' : '✗'}
                    </span>
                  </span>
                )}
              </button>
            );
          })}
          {!sent && (
            <div className="sticky bottom-3">
              {err && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
              <SubmitButton ready={accepting} busy={busy} onClick={send}>
                {accepting ? `Submit · ${flags.length} flagged` : 'Time’s up'}
              </SubmitButton>
            </div>
          )}
        </div>
      )}
    </StudentShell>
  );
}
