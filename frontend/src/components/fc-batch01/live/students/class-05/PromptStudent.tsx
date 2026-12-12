// src/components/fc-batch01/live/students/class-05/PromptStudent.tsx
'use client';

// Activity 01 on the phone (prompt-builder kind): one option per prompt
// part, then a preview of the prompt this student built. After the quality
// key is shown, each part shows good / weak / risky and why.

import { useState } from 'react';
import { FiCheckCircle } from 'react-icons/fi';
import { useActivityLive } from '@/lib/fc-batch01/activity-client';
import { promptData, type PromptQuality } from '@/data/fc-batch01/class-05/live-types';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { useSubmit } from '../class-04/useSubmit';
import { cn } from '@/lib/utils';

const ITEM = '_prompt';
const SUB = 'Activity 01 · Prompt Lab';
const QUALITY: Record<PromptQuality, { label: string; cls: string }> = {
  good: { label: 'Good', cls: 'bg-[#2F7D62]/12 text-[#2F7D62]' },
  weak: { label: 'Weak', cls: 'bg-surface-muted text-foreground-muted' },
  risky: { label: 'Risky', cls: 'bg-danger/10 text-danger' },
};

export default function PromptStudent({ slug, heading }: { slug: string; heading: string }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });
  const accepting = useAccepting(view, offset.current);
  const { submit, busy, error: sendError } = useSubmit(slug, token, ITEM, recordMine);
  const [pick, setPick] = useState<Record<string, string>>({});
  const d = promptData(view);

  if (!view || !d) {
    return (
      <StudentShell heading={heading} sub={SUB}>
        <Loading error={error} />
      </StudentShell>
    );
  }
  if (view.status === 'idle') {
    return (
      <StudentShell heading={heading} sub={SUB} offline={offline}>
        <Waiting text="You will build a research prompt, one part at a time." />
      </StudentShell>
    );
  }

  const sent = mine[ITEM];
  if (sent) {
    const prompt = d.slots
      .map((s) => s.options.find((o) => o.id === sent[s.id])?.text)
      .filter((t): t is string => Boolean(t) && !t!.startsWith('('))
      .join(' ');
    return (
      <StudentShell heading={heading} sub={SUB} offline={offline}>
        <div className="space-y-3">
          <Card>
            <p className="flex items-center gap-2 font-serif text-xl">
              <FiCheckCircle className="h-5 w-5 text-accent" /> Submitted
            </p>
            <p className="mt-1 text-sm text-foreground-muted">Your prompt:</p>
            <p className="mt-2 rounded-xl bg-surface-muted px-3 py-3 font-mono text-[13px] leading-relaxed">{prompt || '(empty)'}</p>
          </Card>
          {d.slots.map((s) => {
            const o = s.options.find((x) => x.id === sent[s.id]);
            const q = o?.quality ? QUALITY[o.quality] : null;
            return (
              <Card key={s.id} className="p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-accent">{s.label}</p>
                  {q && <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', q.cls)}>{q.label}</span>}
                </div>
                <p className="mt-1 text-[13.5px]">{o?.text}</p>
                {o?.why && <p className="mt-1 text-[12.5px] text-foreground-muted">{o.why}</p>}
              </Card>
            );
          })}
          {!d.keyRevealed && <p className="text-center text-sm text-foreground-subtle">Wait for the quality key on the big screen.</p>}
        </div>
      </StudentShell>
    );
  }

  const complete = d.slots.every((s) => pick[s.id]);
  return (
    <StudentShell heading={heading} sub={SUB} offline={offline}>
      <div className="space-y-3">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <h1 className="font-serif text-xl">Build the best prompt</h1>
            <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />
          </div>
          <p className="mt-1 text-sm text-foreground-muted">{d.scenario}</p>
        </Card>
        {d.slots.map((s, i) => (
          <Card key={s.id}>
            <p className="text-sm font-bold">
              {i + 1} · {s.label} <span className="font-normal text-foreground-subtle">— {s.hint}</span>
            </p>
            <div className="mt-2 space-y-1.5">
              {s.options.map((o, k) => (
                <button
                  key={o.id}
                  type="button"
                  disabled={!accepting}
                  onClick={() => setPick((p) => ({ ...p, [s.id]: o.id }))}
                  className={cn('flex w-full gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-[13.5px] leading-snug', pick[s.id] === o.id ? 'border-accent! bg-accent-soft font-semibold' : 'border-border')}
                >
                  <span className="font-mono text-foreground-subtle">{String.fromCharCode(65 + k)}</span>
                  {o.text}
                </button>
              ))}
            </div>
          </Card>
        ))}
        <div className="sticky bottom-3">
          {sendError && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{sendError}</p>}
          <SubmitButton ready={accepting && complete} busy={busy} onClick={() => void submit(pick)}>
            {!accepting ? 'Time’s up' : complete ? 'Submit my prompt' : 'Choose all five parts'}
          </SubmitButton>
        </div>
      </div>
    </StudentShell>
  );
}
