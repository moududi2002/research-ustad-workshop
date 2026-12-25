// src/components/fc-batch01/live/groups/GroupForm.tsx
'use client';

// The shared form of a group. One member holds the pen and types; the others
// see the text appear. Anyone in the group can submit.

import { useCallback, useEffect, useRef, useState } from 'react';
import { FiAward, FiCheck, FiEdit3, FiLoader } from 'react-icons/fi';
import type { C2Paper } from '@/data/fc-batch01/class-02/slide-types';
import { groupDraft, type StudentAction, type useGroupStudent } from '@/lib/fc-batch01/group-client';
import { cn } from '@/lib/utils';
import { Card } from '../students/StudentShell';
import { paperColor } from './PaperCard';

export const FIELD_HINTS: Record<string, string> = {
  area: 'AI for medical imaging',
  existing: 'What problem do all three papers try to solve?',
  methods: 'Models, features, datasets and evaluation',
  findings: 'Main results, with numbers if you can',
  limitations: 'What do the authors themselves say is missing or weak?',
  gap: 'What is still unexplored or not well answered?',
  verify: 'Google Scholar “Cited by” on P2 and P3, search string',
  topic: 'A focused, researchable title',
  why: 'Who benefits, and why now?',
};
const PEN_IDLE_MS = 10_000;

export default function GroupForm({
  slug,
  live,
  papers,
  run,
  busy,
}: {
  slug: string;
  live: ReturnType<typeof useGroupStudent>;
  papers: C2Paper[];
  run: (action: StudentAction, body?: Record<string, unknown>) => Promise<boolean>;
  busy: boolean;
}) {
  const { shared, me, room } = live.view!;
  const holding = room!.pen === me!.code && !room!.submittedAt;
  // While I hold the pen my own text counts; else the group's saved text.
  const [mine, setMine] = useState<Record<string, string> | null>(null);
  const values = holding && mine ? mine : room!.values;
  const unsaved = useRef<Record<string, string>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [save, setSave] = useState<'idle' | 'saving' | 'failed'>('idle');
  const { reload } = live;

  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const batch = unsaved.current;
    if (!Object.keys(batch).length) return true;
    unsaved.current = {};
    setSave('saving');
    try {
      await groupDraft(slug, batch);
      setSave('idle');
      return true;
    } catch (e) {
      const status = (e as { status?: number }).status ?? 0;
      if (status === 409 || status === 403) {
        // The pen moved on: show what the group has now.
        setMine(null);
        setSave('idle');
        void reload();
      } else {
        unsaved.current = { ...batch, ...unsaved.current };
        setSave('failed');
        timer.current = setTimeout(() => void flush(), 3000);
      }
      return false;
    }
  }, [slug, reload]);

  useEffect(
    () => () => {
      if (timer.current) void flush();
    },
    [flush],
  );

  const change = (patch: Record<string, string>) => {
    setMine({ ...values, ...patch });
    unsaved.current = { ...unsaved.current, ...patch };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 600);
  };

  const take = async () => {
    setMine(null);
    unsaved.current = {};
    await run('pen', { action: 'take' });
  };
  const release = async () => {
    if (await flush()) await run('pen', { action: 'release' });
  };
  const submit = async () => {
    if (await flush()) await run('submit');
  };

  /* can the pen be taken from someone who stopped typing? */
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!room!.pen || holding) return;
    const tick = () => setNow(Date.now() + live.offset);
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [room, holding, live.offset]);
  const other = room!.pen && !holding ? room!.pen : null;
  const otherBusy = other !== null && room!.penAt !== null && now - new Date(room!.penAt).getTime() < PEN_IDLE_MS;

  const missing = [
    ...(room!.name ? [] : ['a group name']),
    ...shared.fields.flatMap((f) =>
      (values[f.key] ?? '').trim().length < 2 ? [f.label] : f.evidence && !values[`${f.key}__ev`] ? [`evidence for “${f.label}”`] : [],
    ),
  ];

  if (room!.submittedAt) {
    return (
      <Card>
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
            {room!.verified ? <FiAward className="h-6 w-6" aria-hidden /> : <FiCheck className="h-6 w-6" aria-hidden />}
          </span>
          <div>
            <h2 className="text-xl">{room!.verified ? 'Evidence checked by your instructor' : 'Submitted'}</h2>
            <p className="text-[13.5px] text-foreground-muted">
              {room!.submittedBy ? `${room!.submittedBy} sent it for the group.` : 'Your analysis was sent when the time ended.'} Voting opens soon.
            </p>
          </div>
        </div>
        <dl className="mt-4 divide-y divide-border border-t border-border">
          {shared.fields.map((f) => (
            <div key={f.key} className="py-2.5">
              <dt className="text-[12.5px] font-semibold text-foreground-muted">{f.label}</dt>
              <dd className="text-[14.5px] leading-snug">{room!.values[f.key]}</dd>
            </div>
          ))}
        </dl>
        <button type="button" disabled={busy} onClick={() => void run('reopen')} className="mt-2 min-h-11 w-full rounded-xl border border-border text-[14px] font-semibold text-foreground-muted hover:border-accent! hover:text-accent">
          Change something
        </button>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div
        className={cn(
          'sticky top-14 z-10 flex min-h-[60px] items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-sm',
          holding ? 'border-accent! bg-accent-soft' : 'border-border bg-surface',
        )}
      >
        <FiEdit3 className={cn('h-5 w-5 shrink-0', holding ? 'text-accent' : 'text-foreground-subtle')} aria-hidden />
        <p className="min-w-0 flex-1 text-[14px] leading-snug">
          {holding ? (
            <>
              <b>You have the pen.</b>{' '}
              <span className="text-foreground-muted">{save === 'saving' ? 'Saving…' : save === 'failed' ? 'Not saved yet, trying again…' : 'Your group sees what you write.'}</span>
            </>
          ) : otherBusy ? (
            <>
              <b>{other}</b> is writing now.
            </>
          ) : other ? (
            <>
              <b>{other}</b> has stopped writing.
            </>
          ) : (
            'Take the pen to write for your group.'
          )}
        </p>
        {holding ? (
          <button type="button" disabled={busy} onClick={() => void release()} className="min-h-10 shrink-0 rounded-xl border border-accent/50! bg-surface px-3.5 text-[13.5px] font-semibold text-accent">
            Pass the pen
          </button>
        ) : (
          <button type="button" disabled={busy || otherBusy} onClick={() => void take()} className="min-h-10 shrink-0 rounded-xl bg-accent px-3.5 text-[13.5px] font-semibold text-white hover:bg-accent-hover disabled:opacity-40">
            Take the pen
          </button>
        )}
      </div>

      {shared.fields.map((f, i) => {
        const v = values[f.key] ?? '';
        const ev = (values[`${f.key}__ev`] ?? '').split(',').filter(Boolean);
        return (
          <Card key={f.key} className={cn('p-4', f.evidence && 'border-highlight/40!')}>
            <label className="block">
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-[14.5px] font-bold">
                  {i + 1}. {f.label}
                </span>
                {holding && (
                  <span className={cn('font-mono text-[11.5px]', v.length > f.maxLength * 0.9 ? 'text-danger' : 'text-foreground-subtle')}>
                    {v.length}/{f.maxLength}
                  </span>
                )}
              </span>
              <textarea
                value={v}
                readOnly={!holding}
                maxLength={f.maxLength}
                rows={2}
                placeholder={FIELD_HINTS[f.key]}
                onChange={(e) => change({ [f.key]: e.target.value })}
                className={cn(
                  'mt-2 w-full resize-none rounded-xl border px-3 py-2.5 text-[16px] leading-snug outline-none [field-sizing:content] placeholder:text-foreground-subtle/70',
                  holding ? 'border-border bg-background focus:border-accent!' : 'border-transparent! bg-surface-muted',
                )}
              />
            </label>
            {f.evidence && (
              <div className="mt-2.5">
                <p className="text-[13px] font-semibold text-highlight">Which paper shows this?</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {papers.map((p) => {
                    const on = ev.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={!holding}
                        aria-pressed={on}
                        onClick={() => change({ [`${f.key}__ev`]: (on ? ev.filter((x) => x !== p.id) : [...ev, p.id]).join(',') })}
                        className={cn('min-h-10 rounded-full border-2 px-3.5 text-[13px] font-semibold', on ? 'text-white' : 'border-border! text-foreground-muted', !holding && !on && 'opacity-60')}
                        style={on ? { background: paperColor(p.id), borderColor: paperColor(p.id) } : undefined}
                      >
                        {on && '✓ '}
                        {p.id} · {p.short.replace(/ \(.*/, '')}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>
        );
      })}

      <button
        type="button"
        disabled={busy || missing.length > 0}
        onClick={() => void submit()}
        className={cn(
          'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold',
          missing.length ? 'bg-border/60 text-foreground-muted' : 'bg-accent text-white hover:bg-accent-hover',
        )}
      >
        {busy && <FiLoader className="animate-spin" aria-hidden />}
        {missing.length ? `Still needed: ${missing[0]}${missing.length > 1 ? ` and ${missing.length - 1} more` : ''}` : 'Submit for our group'}
      </button>
    </div>
  );
}
