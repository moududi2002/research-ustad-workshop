// src/components/fc-batch01/live/students/class-05/RankStudent.tsx
'use client';

// Ice-breaker on the phone (rank-poll kind): tap your top N items in order.
// Tapping a picked item removes it; the order is shown as 1st / 2nd / 3rd.

import { useState } from 'react';
import { FiCheckCircle } from 'react-icons/fi';
import { useActivityLive } from '@/lib/fc-batch01/activity-client';
import { rankData } from '@/data/fc-batch01/class-05/live-types';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { useSubmit } from '../class-04/useSubmit';
import { cn } from '@/lib/utils';

const ITEM = '_rank';
const ORD = ['1st', '2nd', '3rd', '4th', '5th'];

export default function RankStudent({ slug, heading, sub }: { slug: string; heading: string; sub: string }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });
  const accepting = useAccepting(view, offset.current);
  const { submit, busy, error: sendError } = useSubmit(slug, token, ITEM, recordMine);
  const [order, setOrder] = useState<string[]>([]);
  const d = rankData(view);

  if (!view || !d) {
    return (
      <StudentShell heading={heading} sub={sub}>
        <Loading error={error} />
      </StudentShell>
    );
  }
  if (view.status === 'idle') {
    return (
      <StudentShell heading={heading} sub={sub} offline={offline}>
        <Waiting text="A quick question about AI research assistants will appear here." />
      </StudentShell>
    );
  }

  const sent = mine[ITEM];
  if (sent) {
    const picked = (sent.order ?? '').split('|');
    const sorted = d.items.slice().sort((a, b) => b.points - a.points);
    return (
      <StudentShell heading={heading} sub={sub} offline={offline}>
        <div className="space-y-3">
          <Card>
            <p className="flex items-center gap-2 font-serif text-xl">
              <FiCheckCircle className="h-5 w-5 text-accent" /> Thanks — look at the big screen!
            </p>
            <p className="mt-1 text-sm text-foreground-muted">{d.submissions} rankings so far. The class order:</p>
            <ol className="mt-3 space-y-1.5">
              {sorted.map((it, i) => {
                const mineAt = picked.indexOf(it.id);
                return (
                  <li key={it.id} className={cn('flex items-center justify-between rounded-lg border px-3 py-2 text-sm', mineAt >= 0 ? 'border-accent! bg-accent-soft' : 'border-border')}>
                    <span>
                      <b className="mr-1.5 font-mono">{i + 1}</b>
                      {it.label}
                    </span>
                    <span className="font-mono text-xs">{mineAt >= 0 ? `you: ${ORD[mineAt]}` : `${it.points} pt`}</span>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>
      </StudentShell>
    );
  }

  const toggle = (id: string) =>
    setOrder((o) => (o.includes(id) ? o.filter((x) => x !== id) : o.length < d.picks ? [...o, id] : o));
  const complete = order.length === d.picks;

  return (
    <StudentShell heading={heading} sub={sub} offline={offline}>
      <div className="space-y-3">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <h1 className="font-serif text-xl">{d.question}</h1>
            <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />
          </div>
          <p className="mt-1 text-sm text-foreground-muted">
            Tap {d.picks} tasks in order — first tap = your 1st choice. Tap again to remove.
          </p>
        </Card>
        <div className="space-y-2">
          {d.items.map((it) => {
            const at = order.indexOf(it.id);
            return (
              <button
                key={it.id}
                type="button"
                disabled={!accepting}
                onClick={() => toggle(it.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border-2 bg-surface px-3 py-3 text-left text-[15px]',
                  at >= 0 ? 'border-accent! bg-accent-soft font-semibold' : 'border-border',
                )}
              >
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-bold', at >= 0 ? 'bg-accent text-white' : 'bg-surface-muted text-foreground-subtle')}>
                  {at >= 0 ? ORD[at] : '·'}
                </span>
                {it.label}
              </button>
            );
          })}
        </div>
        <div className="sticky bottom-3">
          {sendError && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{sendError}</p>}
          <SubmitButton ready={accepting && complete} busy={busy} onClick={() => void submit({ order: order.join('|') })}>
            {!accepting ? 'Time’s up' : complete ? 'Submit' : `Pick ${d.picks - order.length} more`}
          </SubmitButton>
        </div>
      </div>
    </StudentShell>
  );
}
