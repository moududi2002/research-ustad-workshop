// src/components/fc-batch01/live/students/class-03/PathStudent.tsx
'use client';

// Class 03 ice-breaker on the phone: four taps build one "research path".

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiArrowRight, FiCheckCircle } from 'react-icons/fi';
import { respondActivity, useActivityLive } from '@/lib/fc-batch01/activity-client';
import { LIVE_COLORS } from '../../LiveVisuals';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { cn } from '@/lib/utils';

const SUB = 'Ice-breaker · How would you investigate?';

export default function PathStudent({ slug, heading }: { slug: string; heading: string }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });
  const accepting = useAccepting(view, offset.current);
  const [ans, setAns] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!view?.path) {
    return (
      <StudentShell heading={heading} sub={SUB}>
        <Loading error={error} />
      </StudentShell>
    );
  }
  const steps = view.path.steps;
  const done = mine._path;
  const all = steps.every((s) => ans[s.id]);

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      const v = await respondActivity(slug, { itemId: '_path', clientToken: token, payload: ans });
      recordMine('_path', ans, v);
    } catch (e) {
      if ((e as { status?: number }).status === 409) recordMine('_path', ans);
      else setErr(e instanceof Error ? e.message : 'Could not submit');
    } finally {
      setBusy(false);
    }
  };

  return (
    <StudentShell heading={heading} sub={SUB} offline={offline}>
      {view.status === 'idle' ? (
        <Waiting text="Think for a minute: how would you study whether smartphone use affects students’ grades? The questions open soon." />
      ) : (
        <div className="space-y-4">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <p className="font-serif text-lg italic leading-snug">“Does excessive smartphone usage affect university students’ academic performance?”</p>
              {!done && <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />}
            </div>
          </Card>
          {done && (
            <Card className="border-accent/50!">
              <p className="flex items-center gap-2 font-semibold text-accent">
                <FiCheckCircle /> Your research path
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px]">
                {steps.map((s, i) => (
                  <span key={s.id} className="flex items-center gap-1.5">
                    <span className="rounded-full bg-accent-soft px-2.5 py-1 font-semibold text-accent">{s.options.find((o) => o.id === done[s.id])?.label}</span>
                    {i < steps.length - 1 && <FiArrowRight className="h-3 w-3" />}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-xs text-foreground-muted">Look at the big screen — your path is one of the bands. Be ready to justify it!</p>
            </Card>
          )}
          {steps.map((s, si) => (
            <Card key={s.id}>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">Step {si + 1}</p>
              <p className="mt-0.5 font-semibold">{s.label}</p>
              <div className="mt-3 space-y-2">
                {s.options.map((o, oi) => {
                  const on = (done ?? ans)[s.id] === o.id;
                  const pct = s.percents[o.id] ?? 0;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      disabled={Boolean(done) || !accepting}
                      onClick={() => setAns((a) => ({ ...a, [s.id]: o.id }))}
                      className={cn('relative flex w-full items-center gap-2 overflow-hidden rounded-xl border-2 px-3 py-2.5 text-left text-[14px] font-medium', on ? 'text-white' : 'border-border! bg-background')}
                      style={on ? { background: LIVE_COLORS[oi], borderColor: LIVE_COLORS[oi] } : undefined}
                    >
                      {done && !on && <motion.span className="absolute inset-y-0 left-0" style={{ background: `${LIVE_COLORS[oi]}22` }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} />}
                      <span className="relative flex-1">{o.label}</span>
                      {done && <span className="relative font-mono text-xs font-bold">{pct}%</span>}
                    </button>
                  );
                })}
              </div>
            </Card>
          ))}
          {!done && (
            <div className="sticky bottom-3">
              {err && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
              <SubmitButton ready={all && accepting} busy={busy} onClick={send}>
                {accepting ? (all ? 'Submit my path' : `Choose all four (${Object.keys(ans).length}/4)`) : 'Time’s up'}
              </SubmitButton>
            </div>
          )}
        </div>
      )}
    </StudentShell>
  );
}
