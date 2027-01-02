// src/components/fc-batch01/live/students/class-03/DesignStudent.tsx
'use client';

// Activity 03 on the phone. Group mode (Classroom Management) decides what
// opens: virtual groups with code names, or this form (one phone per group).
// Phase 1: design a methodology. Phase 2: review another group's design —
// could you repeat their study? Afterwards: your own reproducibility score.

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiArrowRight, FiCheckCircle, FiRepeat } from 'react-icons/fi';
import type { ActivityPublicView } from '@/data/fc-batch01/live/activity-types';
import { respondActivity, useActivityLive } from '@/lib/fc-batch01/activity-client';
import { useGroupStudent } from '@/lib/fc-batch01/group-client';
import GroupStudent from '../../groups/GroupStudent';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { cn } from '@/lib/utils';

const SUB = 'Activity 03 · Research Designer';
const COLORS: Record<string, string> = { A: '#3A5A78', B: '#333456', C: '#C99589' };

const HINTS: Record<string, string> = {
  rq: 'e.g. Is daily study time related to CGPA among undergraduate students?',
  population: 'Who or what? e.g. undergraduates of 3 public universities / a public diabetes dataset',
  sampling: 'How selected and how many? e.g. stratified random, 300 students',
  collection: 'Instrument & procedure, e.g. 20-item online questionnaire, piloted with 15 students',
  analysis: 'e.g. descriptive stats + multiple regression in Python',
};

type Props = { slug: string; heading: string };

export default function DesignStudent(props: Props) {
  const live = useGroupStudent(props.slug);
  if (live.mode === 'on') return <GroupStudent {...props} sub={SUB} papers={[]} live={live} />;
  if (live.mode === 'off') return <SimpleDesign {...props} />;
  return (
    <StudentShell heading={props.heading} sub={SUB}>
      <Loading error={null} />
    </StudentShell>
  );
}

function SimpleDesign({ slug, heading }: Props) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });

  if (!view?.design) {
    return (
      <StudentShell heading={heading} sub={SUB}>
        <Loading error={error} />
      </StudentShell>
    );
  }
  const d = view.design;
  const myDesign = mine._design;
  const myReview = mine._review;

  return (
    <StudentShell heading={heading} sub={SUB} offline={offline}>
      {view.status === 'idle' ? (
        <Waiting text="Form a group of 3–5. One phone per group keeps this page open — the design form opens when your instructor starts." />
      ) : d.phase === 0 ? (
        myDesign ? (
          <Done title="Design submitted ✓" text="Wait for the swap — your phone will soon show another group’s design to review." />
        ) : (
          <DesignForm slug={slug} token={token} view={view} offsetMs={offset.current} onDone={recordMine} />
        )
      ) : (
        <div className="space-y-4">
          {!myDesign ? (
            <Done title="Swap & review is running" text="Only phones that submitted a design receive another group’s design to review." />
          ) : myReview ? (
            <MyScore view={view} values={myDesign} />
          ) : d.assigned ? (
            <ReviewForm slug={slug} token={token} view={view} offsetMs={offset.current} onDone={recordMine} />
          ) : (
            <Done title="Waiting for another design…" text="At least two groups must submit before designs can be swapped." />
          )}
        </div>
      )}
    </StudentShell>
  );
}

function Done({ title, text }: { title: string; text: string }) {
  return (
    <Card>
      <div className="py-4 text-center">
        <FiRepeat className="mx-auto h-10 w-10 text-accent" />
        <h1 className="mt-3 font-serif text-xl">{title}</h1>
        <p className="mt-1 text-sm text-foreground-muted">{text}</p>
      </div>
    </Card>
  );
}

type OnDone = (itemId: string, values: Record<string, string>, v?: ActivityPublicView) => void;

const draftKey = (slug: string) => `fc-batch01.draft.${slug}`;
function readDraft(slug: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(draftKey(slug)) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

function DesignForm({ slug, token, view, offsetMs, onDone }: { slug: string; token: string; view: ActivityPublicView; offsetMs: number; onDone: OnDone }) {
  const d = view.design!;
  // rendered only after the live view loaded (client side)
  const [v, setV] = useState<Record<string, string>>(() => readDraft(slug));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const accepting = useAccepting(view, offsetMs);

  useEffect(() => {
    try {
      localStorage.setItem(draftKey(slug), JSON.stringify(v));
    } catch {
      /* ignore */
    }
  }, [slug, v]);

  const set = (k: string, val: string) => setV((s) => ({ ...s, [k]: val }));
  const multi = (k: string) => (v[k] ?? '').split('|').filter(Boolean);
  const missing = [
    (v.name ?? '').trim().length < 2 ? 'group name' : null,
    !v.scenario ? 'scenario' : null,
    ...d.fields.map((f) =>
      f.type === 'multi' ? (multi(f.key).length < (f.min ?? 1) ? f.label : null) : (v[f.key] ?? '').trim().length < 2 ? f.label : null,
    ),
  ].filter(Boolean) as string[];

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await respondActivity(slug, { itemId: '_design', clientToken: token, payload: v });
      onDone('_design', v, res);
      try {
        localStorage.removeItem(draftKey(slug));
      } catch {
        /* ignore */
      }
    } catch (e) {
      if ((e as { status?: number }).status === 409) onDone('_design', v);
      else setErr(e instanceof Error ? e.message : 'Could not submit');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-serif text-xl">Design your study</h1>
            <p className="mt-1 text-sm text-foreground-muted">Another group will check whether they could repeat it — be specific!</p>
          </div>
          <Countdown endsAt={view.windowEndsAt} offsetMs={offsetMs} active={view.status === 'live'} />
        </div>
        <input value={v.name ?? ''} maxLength={40} onChange={(e) => set('name', e.target.value)} placeholder="Group name" className="mt-3 w-full rounded-xl border border-border bg-background px-3 py-2.5 outline-none focus:border-accent!" />
      </Card>
      <Card>
        <p className="text-sm font-bold">Choose a scenario</p>
        <div className="mt-2 space-y-2">
          {d.scenarios.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => set('scenario', s.id)}
              className={cn('flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left', v.scenario === s.id ? 'text-white' : 'border-border!')}
              style={v.scenario === s.id ? { background: COLORS[s.id], borderColor: COLORS[s.id] } : undefined}
            >
              <span className="font-serif text-2xl font-semibold leading-none">{s.id}</span>
              <span>
                <span className="block text-[11px] font-bold uppercase tracking-wider opacity-80">{s.label}</span>
                <span className="block text-[13.5px] leading-snug">{s.title}</span>
              </span>
            </button>
          ))}
        </div>
      </Card>
      {d.fields.map((f, i) => (
        <Card key={f.key}>
          <p className="text-sm font-bold">
            <span className="mr-1 font-mono text-xs text-accent">{i + 1}.</span>
            {f.label}
          </p>
          {f.type === 'text' && (
            <textarea value={v[f.key] ?? ''} maxLength={f.maxLength} rows={2} onChange={(e) => set(f.key, e.target.value)} placeholder={HINTS[f.key] ?? ''} className="mt-2 w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-accent!" />
          )}
          {f.type !== 'text' && (
            <div className="mt-2 flex flex-wrap gap-2">
              {(f.options ?? []).map((o) => {
                const on = f.type === 'choice' ? v[f.key] === o : multi(f.key).includes(o);
                return (
                  <button
                    key={o}
                    type="button"
                    onClick={() => (f.type === 'choice' ? set(f.key, o) : set(f.key, (on ? multi(f.key).filter((x) => x !== o) : [...multi(f.key), o]).join('|')))}
                    className={cn('rounded-full border-2 px-3 py-1.5 text-[13px] font-semibold', on ? 'border-accent! bg-accent text-white' : 'border-border! text-foreground-muted')}
                  >
                    {on && f.type === 'multi' ? '✓ ' : ''}
                    {o}
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      ))}
      <div className="sticky bottom-3">
        {err && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
        <SubmitButton ready={!missing.length && accepting} busy={busy} onClick={send}>
          {!accepting ? 'Time’s up' : missing.length ? `Still needed: ${missing[0]}${missing.length > 1 ? ` (+${missing.length - 1})` : ''}` : 'Submit our design'}
        </SubmitButton>
      </div>
    </div>
  );
}

function ReviewForm({ slug, token, view, offsetMs, onDone }: { slug: string; token: string; view: ActivityPublicView; offsetMs: number; onDone: OnDone }) {
  const d = view.design!;
  const a = d.assigned!;
  const [ans, setAns] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const accepting = useAccepting(view, offsetMs);
  const all = d.checks.every((c) => ans[c.id]);
  const scen = d.scenarios.find((s) => s.id === a.values.scenario);

  const send = async () => {
    setBusy(true);
    setErr(null);
    const payload = { ...ans, target: a.id };
    try {
      const res = await respondActivity(slug, { itemId: '_review', clientToken: token, payload });
      onDone('_review', payload, res);
    } catch (e) {
      if ((e as { status?: number }).status === 409) onDone('_review', payload);
      else setErr(e instanceof Error ? e.message : 'Could not submit');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <Card className="border-[#C99589]!">
        <div className="flex items-start justify-between gap-3">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#C99589]">
            <FiRepeat /> Swap · review this design
          </p>
          <Countdown endsAt={view.windowEndsAt} offsetMs={offsetMs} active={view.status === 'live'} />
        </div>
        <h1 className="mt-1 font-serif text-xl">{a.name}</h1>
        <p className="text-xs text-foreground-muted">
          Scenario {scen?.id} · {scen?.label}
        </p>
        <div className="mt-3 space-y-1.5">
          {d.fields.map((f) => (
            <div key={f.key} className="rounded-lg bg-surface-muted px-3 py-1.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-foreground-subtle">{f.label}</p>
              <p className="text-[13.5px] leading-snug">{(a.values[f.key] ?? '').split('|').join(' · ')}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <p className="font-semibold">Could your group repeat this study?</p>
        <div className="mt-3 space-y-3">
          {d.checks.map((c) => (
            <div key={c.id}>
              <p className="text-[13.5px]">{c.label}</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(['yes', 'no'] as const).map((x) => (
                  <button
                    key={x}
                    type="button"
                    onClick={() => setAns((s) => ({ ...s, [c.id]: x }))}
                    className={cn('rounded-xl border-2 py-2 text-sm font-semibold', ans[c.id] === x ? (x === 'yes' ? 'border-accent! bg-accent text-white' : 'border-danger! bg-danger text-white') : 'border-border!')}
                  >
                    {x === 'yes' ? 'Yes' : 'Not clear'}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <textarea value={ans.tip ?? ''} maxLength={180} rows={2} onChange={(e) => setAns((s) => ({ ...s, tip: e.target.value }))} placeholder="One suggestion to make it repeatable (optional)" className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-accent!" />
        </div>
      </Card>
      <div className="sticky bottom-3">
        {err && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
        <SubmitButton ready={all && accepting} busy={busy} onClick={send}>
          {accepting ? (all ? 'Send our review' : 'Answer all five checks') : 'Time’s up'}
        </SubmitButton>
      </div>
    </div>
  );
}

function MyScore({ view, values }: { view: ActivityPublicView; values: Record<string, string> }) {
  const d = view.design!;
  const card = d.cards.find((c) => c.name === values.name && c.values.rq === values.rq);
  return (
    <div className="space-y-3">
      <Card className="border-accent/50!">
        <p className="flex items-center gap-2 font-semibold text-accent">
          <FiCheckCircle /> Review sent — thank you!
        </p>
        <p className="mt-1 text-sm text-foreground-muted">Here is how another group judged your design:</p>
      </Card>
      <Card>
        {!card || card.reviews.count === 0 ? (
          <p className="text-sm italic text-foreground-subtle">No review of your design yet — it will appear here.</p>
        ) : (
          <>
            <p className="font-serif text-3xl font-semibold">{card.reviews.score}%</p>
            <p className="text-xs text-foreground-muted">“could we repeat it?” score · {card.reviews.count} review(s)</p>
            <ul className="mt-3 space-y-2">
              {d.checks.map((c) => (
                <li key={c.id}>
                  <p className="text-[12.5px]">{c.label}</p>
                  <div className="mt-0.5 h-2 overflow-hidden rounded-full bg-surface-muted">
                    <motion.div className="h-full bg-accent" initial={{ width: 0 }} animate={{ width: `${card.reviews.checks[c.id] ?? 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            {card.reviews.tips.map((t) => (
              <p key={t} className="mt-2 flex items-start gap-1.5 rounded-lg bg-highlight/10 px-2.5 py-1.5 text-[13px]">
                <FiArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-highlight" /> {t}
              </p>
            ))}
          </>
        )}
      </Card>
    </div>
  );
}
