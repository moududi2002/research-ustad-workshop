// src/components/usa-undergrad/live/WallStudent.tsx — phone page of a card wall (next actions, Q&A)
'use client';

import { useState } from 'react';
import { FiCheckCircle, FiHeart } from 'react-icons/fi';
import { respondActivity, useActivityLive } from '@/lib/fc-batch01/activity-client';
import {
  Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting,
} from '@/components/fc-batch01/live/students/StudentShell';
import type { UsaActivity } from '@/data/usa-undergrad/activities';
import { wallData } from '@/data/usa-undergrad/live-types';
import { cn } from '@/lib/utils';
import { TurnedOff, USA_SHELL } from './student-kit';

const EMPTY: Record<string, string> = {};

export default function WallStudent({ activity }: { activity: UsaActivity }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(activity.slug, { enabled: Boolean(token), clientToken: token });
  const accepting = useAccepting(view, offset.current);
  const [vals, setVals] = useState<Record<string, string>>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const d = wallData(view);
  const shell = { ...USA_SHELL, sub: activity.label, offline };

  if (!view || !d) return <StudentShell {...shell} offline={false}><Loading error={error} /></StudentShell>;
  if (view.settings?.enabled === false) return <StudentShell {...shell}><TurnedOff /></StudentShell>;

  const sent = Array.from({ length: d.maxCards }, (_, i) => mine[`c${i + 1}`]).filter(Boolean);
  if (view.status === 'idle' && !sent.length) {
    return <StudentShell {...shell}><Waiting text="You can write here when the host starts it. Keep this page open." /></StudentShell>;
  }

  const send = async (itemId: string, payload: Record<string, string>) => {
    setBusy(true);
    setSendError(null);
    try {
      const v = await respondActivity(activity.slug, { itemId, clientToken: token, payload });
      recordMine(itemId, payload, v);
      return true;
    } catch (e) {
      // Already stored (sent twice on a slow connection): show it as sent.
      if ((e as { status?: number }).status === 409) {
        recordMine(itemId, payload);
        return true;
      }
      setSendError(e instanceof Error ? e.message : 'Could not send. Try again.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const slot = Array.from({ length: d.maxCards }, (_, i) => `c${i + 1}`).find((id) => !mine[id]);
  const complete = d.fields.every((f) => (vals[f.id] ?? '').trim().length >= 2);
  const submit = async () => {
    if (!slot) return;
    const payload: Record<string, string> = { name: (vals.name ?? '').trim() };
    for (const f of d.fields) payload[f.id] = (vals[f.id] ?? '').trim();
    if (await send(slot, payload)) setVals({ name: payload.name });
  };

  const others = d.votes
    ? d.cards.slice().sort((a, b) => Number(a.answered) - Number(b.answered) || b.votes - a.votes || a.createdAt.localeCompare(b.createdAt))
    : [];
  const input = 'mt-1.5 w-full rounded-xl border-2 border-border bg-background px-3.5 py-3 text-base placeholder:text-foreground-subtle focus:border-accent!';

  return (
    <StudentShell {...shell}>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-serif text-[22px] leading-tight">{d.prompt}</h1>
          <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />
        </div>

        {sent.map((s, i) => (
          <Card key={i} className="p-4">
            <p className="flex items-center gap-2 text-[15px] font-bold text-accent">
              <FiCheckCircle className="h-4 w-4 shrink-0" /> Sent{view.settings?.approveFirst ? '. The host reads it before it goes on the screen.' : ''}
            </p>
            {d.fields.map((f) => (
              <div key={f.id} className="mt-2">
                {d.fields.length > 1 && <p className="text-[13px] text-foreground-subtle">{f.label}</p>}
                <p className="break-words text-[15px] font-semibold">{s[f.id]}</p>
              </div>
            ))}
          </Card>
        ))}

        {slot && (accepting || !sent.length) && (
          <Card className="p-4">
            {sent.length > 0 && <p className="mb-3 text-[15px] text-foreground-muted">You can send {d.maxCards - sent.length} more.</p>}
            <div className="space-y-4">
              {d.fields.map((f) => (
                <label key={f.id} className="block text-[15px] font-bold leading-snug">
                  {f.label}
                  <textarea
                    rows={f.max > 100 ? 3 : 2}
                    maxLength={f.max}
                    value={vals[f.id] ?? ''}
                    placeholder={f.placeholder}
                    disabled={!accepting}
                    onChange={(e) => setVals((v) => ({ ...v, [f.id]: e.target.value }))}
                    className={cn(input, 'font-normal')}
                  />
                </label>
              ))}
              <label className="block text-[15px] font-bold">
                Your first name <span className="font-normal text-foreground-subtle">(optional)</span>
                <input
                  maxLength={30}
                  value={vals.name ?? ''}
                  disabled={!accepting}
                  autoComplete="given-name"
                  onChange={(e) => setVals((v) => ({ ...v, name: e.target.value }))}
                  className={cn(input, 'font-normal')}
                />
              </label>
            </div>
            <p className="mb-3 mt-3 text-[13px] leading-relaxed text-foreground-subtle">Everyone in the workshop can see this. Leave out phone numbers and private details.</p>
            {sendError && <p role="alert" className="mb-2 text-sm font-semibold text-danger">{sendError}</p>}
            <SubmitButton ready={accepting && complete} busy={busy} onClick={() => void submit()}>
              {!accepting ? 'Time is up' : d.votes ? 'Send my question' : 'Send my 3 actions'}
            </SubmitButton>
          </Card>
        )}

        {others.length > 0 && (
          <section>
            <h2 className="mb-2 font-serif text-lg">Questions from everyone</h2>
            <ul className="space-y-2">
              {others.map((c) => {
                const voted = Boolean(mine[`v-${c.id}`]);
                return (
                  <li key={c.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-[15px] leading-snug">{c.values.question}</p>
                      <p className="mt-0.5 text-[13px] text-foreground-subtle">{c.answered ? 'Answered' : c.name}</p>
                    </div>
                    <button
                      type="button"
                      disabled={voted || !accepting || busy || c.answered}
                      aria-label={voted ? `You voted. ${c.votes} votes` : `I have this question too. ${c.votes} votes`}
                      onClick={() => void send(`v-${c.id}`, {})}
                      className={cn('flex h-11 min-w-[56px] items-center justify-center gap-1.5 rounded-full border-2 px-3 text-sm font-bold', voted ? 'border-highlight! text-highlight' : 'border-border')}
                    >
                      <FiHeart className={cn('h-4 w-4', voted && 'fill-current')} /> {c.votes}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </StudentShell>
  );
}
