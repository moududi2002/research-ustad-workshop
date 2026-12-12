// src/components/fc-batch01/live/students/class-05/FormStudent.tsx
'use client';

// Generic group-form phone page: renders the fields the backend defines
// (text, link, choice, multi), checks them locally with the same rules and
// submits once. After submitting, the group sees what it sent.

import { useState } from 'react';
import { FiCheckCircle, FiExternalLink } from 'react-icons/fi';
import { useActivityLive } from '@/lib/fc-batch01/activity-client';
import { formData, linkHref, splitMulti, type GroupFormField } from '@/data/fc-batch01/class-05/live-types';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { useSubmit } from '../class-04/useSubmit';
import { cn } from '@/lib/utils';

const ITEM = '_form';
const DOI = /^(?:https?:\/\/(?:dx\.)?doi\.org\/)?10\.\d{4,9}\/\S+$/i;
const URL_RE = /^https?:\/\/[^\s]+\.[^\s]+$/i;

function fieldOk(f: GroupFormField, v: string | undefined) {
  const t = (v ?? '').trim();
  if (f.type === 'text') return (f.optional && !t) || (t.length >= f.min && t.length <= f.max);
  if (f.type === 'link') return (f.optional && !t) || DOI.test(t) || URL_RE.test(t);
  if (f.type === 'choice') return Boolean(t);
  return splitMulti(t).length >= f.min;
}

export default function FormStudent({ slug, heading, sub, waiting }: { slug: string; heading: string; sub: string; waiting: string }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });
  const accepting = useAccepting(view, offset.current);
  const { submit, busy, error: sendError } = useSubmit(slug, token, ITEM, recordMine);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const d = formData(view);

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
        <Waiting text={waiting} />
      </StudentShell>
    );
  }

  const labelOf = (f: GroupFormField, v: string) => (f.type === 'choice' || f.type === 'multi' ? f.options.find((o) => o.id === v)?.label ?? v : v);
  const sent = mine[ITEM];
  if (sent) {
    return (
      <StudentShell heading={heading} sub={sub} offline={offline}>
        <div className="space-y-3">
          <Card>
            <p className="flex items-center gap-2 font-serif text-xl">
              <FiCheckCircle className="h-5 w-5 text-accent" /> Submitted — get ready to present!
            </p>
            <p className="mt-1 text-sm text-foreground-muted">{d.submissions} groups have submitted.</p>
          </Card>
          <Card>
            <dl className="space-y-2">
              {d.fields.map((f) => {
                const v = sent[f.id];
                if (!v) return null;
                const href = f.type === 'link' ? linkHref(v) : undefined;
                return (
                  <div key={f.id}>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-foreground-subtle">{f.label}</dt>
                    <dd className="text-sm">
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-accent">
                          {v} <FiExternalLink className="h-3 w-3" />
                        </a>
                      ) : f.type === 'multi' ? (
                        splitMulti(v).map((x) => labelOf(f, x)).join(' · ')
                      ) : (
                        labelOf(f, v)
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </Card>
        </div>
      </StudentShell>
    );
  }

  const set = (id: string, v: string) => setVals((p) => ({ ...p, [id]: v }));
  const complete = d.fields.every((f) => fieldOk(f, vals[f.id]));
  const send = () => {
    const payload: Record<string, string> = {};
    for (const f of d.fields) if (vals[f.id]) payload[f.id] = vals[f.id].trim();
    void submit(payload);
  };

  return (
    <StudentShell heading={heading} sub={sub} offline={offline}>
      <div className="space-y-3">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <h1 className="font-serif text-xl">Your group’s workflow</h1>
            <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />
          </div>
          <p className="mt-1 text-sm text-foreground-muted">{d.intro}</p>
        </Card>
        {d.fields.map((f) => {
          const v = vals[f.id] ?? '';
          const bad = touched[f.id] && !fieldOk(f, v);
          return (
            <div key={f.id}>
              {f.section && <p className="mb-1.5 mt-4 px-1 text-xs font-bold uppercase tracking-wider text-accent">{f.section}</p>}
              <Card className="p-3.5">
                <label className="block text-sm font-bold" htmlFor={`f-${f.id}`}>
                  {f.label}
                </label>
                {f.hint && <p className="text-xs text-foreground-subtle">{f.hint}</p>}
                {(f.type === 'text' || f.type === 'link') && (
                  <>
                    {f.type === 'text' && f.max > 80 ? (
                      <textarea
                        id={`f-${f.id}`}
                        value={v}
                        maxLength={f.max}
                        rows={3}
                        placeholder={f.placeholder}
                        disabled={!accepting}
                        onChange={(e) => set(f.id, e.target.value)}
                        onBlur={() => setTouched((t) => ({ ...t, [f.id]: true }))}
                        className={cn('mt-2 w-full rounded-xl border bg-background px-3 py-2 text-sm', bad ? 'border-danger!' : 'border-border')}
                      />
                    ) : (
                      <input
                        id={`f-${f.id}`}
                        value={v}
                        maxLength={f.type === 'text' ? f.max : 300}
                        placeholder={f.placeholder}
                        inputMode={f.type === 'link' ? 'url' : undefined}
                        autoCapitalize={f.type === 'link' ? 'off' : undefined}
                        disabled={!accepting}
                        onChange={(e) => set(f.id, e.target.value)}
                        onBlur={() => setTouched((t) => ({ ...t, [f.id]: true }))}
                        className={cn('mt-2 w-full rounded-xl border bg-background px-3 py-2.5 text-sm', bad ? 'border-danger!' : 'border-border')}
                      />
                    )}
                    {bad && (
                      <p className="mt-1 text-xs text-danger">
                        {f.type === 'link' ? 'Paste a DOI (10.xxxx/…) or a full https:// link.' : `Write at least ${f.min} characters.`}
                      </p>
                    )}
                  </>
                )}
                {(f.type === 'choice' || f.type === 'multi') && (
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {f.options.map((o) => {
                      const on = f.type === 'choice' ? v === o.id : splitMulti(v).includes(o.id);
                      return (
                        <button
                          key={o.id}
                          type="button"
                          disabled={!accepting}
                          onClick={() => {
                            if (f.type === 'choice') set(f.id, o.id);
                            else {
                              const cur = splitMulti(v);
                              set(f.id, (on ? cur.filter((x) => x !== o.id) : [...cur, o.id]).join('|'));
                            }
                          }}
                          className={cn('rounded-lg border-2 px-2.5 py-2 text-left text-[13px] leading-snug', on ? 'border-accent! bg-accent-soft font-semibold' : 'border-border')}
                        >
                          {f.type === 'multi' && <span className="mr-1">{on ? '☑' : '☐'}</span>}
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {f.type === 'multi' && <p className="mt-1 text-xs text-foreground-subtle">Pick at least {f.min}.</p>}
              </Card>
            </div>
          );
        })}
        <div className="sticky bottom-3">
          {sendError && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{sendError}</p>}
          <SubmitButton ready={accepting && complete} busy={busy} onClick={send}>
            {!accepting ? 'Time’s up' : complete ? 'Submit our workflow' : 'Fill in every field'}
          </SubmitButton>
        </div>
      </div>
    </StudentShell>
  );
}
