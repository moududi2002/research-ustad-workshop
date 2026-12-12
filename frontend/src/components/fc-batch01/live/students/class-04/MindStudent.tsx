// src/components/fc-batch01/live/students/class-04/MindStudent.tsx
'use client';

// Ice-breaker on the phone: three quick answers (choice · 0–10 slider ·
// match each system to its data). Questions come from the server.

import { useState } from 'react';
import { FiCheckCircle } from 'react-icons/fi';
import { useActivityLive } from '@/lib/fc-batch01/activity-client';
import { mindData } from '@/data/fc-batch01/class-04/live-types';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { useSubmit } from './useSubmit';
import { cn } from '@/lib/utils';

const SUB = 'Ice-breaker · Can Machines Think and Learn?';
const ITEM = '_mind';

export default function MindStudent({ slug, heading }: { slug: string; heading: string }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });
  const accepting = useAccepting(view, offset.current);
  const { submit, busy, error: sendError } = useSubmit(slug, token, ITEM, recordMine);
  const [learn, setLearn] = useState('');
  const [understand, setUnderstand] = useState<number | null>(null);
  const [match, setMatch] = useState<Record<string, string>>({});
  const d = mindData(view);

  if (!view || !d) {
    return (
      <StudentShell heading={heading} sub={SUB}>
        <Loading error={error} />
      </StudentShell>
    );
  }
  const sent = mine[ITEM];
  const complete = Boolean(learn) && understand !== null && d.systems.every((s) => match[s.id]);

  const send = () => {
    const payload: Record<string, string> = { learn, understand: String(understand ?? 0) };
    for (const s of d.systems) payload[`d_${s.id}`] = match[s.id];
    void submit(payload);
  };

  if (view.status === 'idle') {
    return (
      <StudentShell heading={heading} sub={SUB} offline={offline}>
        <Waiting text="Three quick questions about how machines learn will appear here." />
      </StudentShell>
    );
  }

  if (sent) {
    return (
      <StudentShell heading={heading} sub={SUB} offline={offline}>
        <div className="space-y-3">
          <Card>
            <p className="flex items-center gap-2 font-serif text-xl">
              <FiCheckCircle className="h-5 w-5 text-accent" /> Thanks — look at the big screen!
            </p>
            <p className="mt-1 text-sm text-foreground-muted">{d.submissions} answers so far.</p>
          </Card>
          <Card>
            <p className="text-xs font-bold uppercase tracking-wider text-accent">{d.learn.question}</p>
            <ul className="mt-2 space-y-1.5">
              {d.learn.options.map((o) => (
                <li
                  key={o.id}
                  className={cn('flex items-center justify-between rounded-lg border px-3 py-2 text-sm', d.learn.best === o.id ? 'border-accent! bg-accent-soft' : 'border-border', sent.learn === o.id && 'font-semibold')}
                >
                  <span>
                    {o.label}
                    {sent.learn === o.id && ' · you'}
                  </span>
                  <span className="font-mono">{d.learn.percents[o.id] ?? 0}%</span>
                </li>
              ))}
            </ul>
            {d.learn.why && <p className="mt-2 text-sm text-foreground-muted">{d.learn.why}</p>}
          </Card>
          {d.data.key && (
            <Card>
              <p className="text-xs font-bold uppercase tracking-wider text-accent">{d.data.question}</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {d.systems.map((s) => {
                  const ok = sent[`d_${s.id}`] === d.data.key?.[s.id];
                  return (
                    <li key={s.id} className="rounded-lg bg-surface-muted px-3 py-2">
                      <b>{s.label}</b> → {d.data.options.find((o) => o.id === d.data.key?.[s.id])?.label} {ok ? '✓' : '✗'}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </div>
      </StudentShell>
    );
  }

  return (
    <StudentShell heading={heading} sub={SUB} offline={offline}>
      <div className="space-y-3">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <h1 className="font-serif text-xl">Can machines think and learn?</h1>
            <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />
          </div>
          <p className="mt-1 text-sm text-foreground-muted">A computer system can… {d.systems.map((s) => s.label.toLowerCase()).join(' · ')}.</p>
        </Card>

        <Card>
          <p className="text-sm font-bold">1 · {d.learn.question}</p>
          <div className="mt-2 space-y-1.5">
            {d.learn.options.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setLearn(o.id)}
                className={cn('block w-full rounded-xl border-2 px-3 py-2.5 text-left text-sm', learn === o.id ? 'border-accent! bg-accent-soft font-semibold' : 'border-border')}
              >
                {o.label}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <p className="text-sm font-bold">2 · {d.understand.question}</p>
          <div className="mt-3 text-center font-serif text-4xl text-accent">{understand ?? '–'}</div>
          <input
            type="range"
            min={0}
            max={10}
            value={understand ?? 5}
            onChange={(e) => setUnderstand(Number(e.target.value))}
            onClick={(e) => setUnderstand(Number((e.target as HTMLInputElement).value))}
            className="mt-2 w-full accent-[#3A5A78]"
            aria-label={d.understand.question}
          />
          <div className="flex justify-between text-xs text-foreground-subtle">
            <span>0 · {d.understand.left}</span>
            <span>{d.understand.right} · 10</span>
          </div>
        </Card>

        <Card>
          <p className="text-sm font-bold">3 · {d.data.question}</p>
          <div className="mt-2 space-y-3">
            {d.systems.map((s) => (
              <div key={s.id}>
                <p className="text-sm font-semibold">{s.label}</p>
                <div className="mt-1 grid grid-cols-2 gap-1.5">
                  {d.data.options.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setMatch((m) => ({ ...m, [s.id]: o.id }))}
                      className={cn('rounded-lg border px-2 py-1.5 text-left text-[12.5px] leading-snug', match[s.id] === o.id ? 'border-accent! bg-accent-soft font-semibold' : 'border-border')}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="sticky bottom-3">
          {sendError && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{sendError}</p>}
          <SubmitButton ready={accepting && complete} busy={busy} onClick={send}>
            {!accepting ? 'Time’s up' : complete ? 'Submit' : 'Answer all three'}
          </SubmitButton>
        </div>
      </div>
    </StudentShell>
  );
}
