// src/components/fc-batch01/live/students/class-02/DetectiveStudent.tsx
'use client';

// Activity 03 on the phone — one phone per group fills the gap-analysis
// matrix. Limitations and the gap must cite at least one paper (P1–P3);
// the server rejects them otherwise. A draft is kept in localStorage so a
// refresh does not lose the group's work.

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiAward, FiCheckCircle, FiChevronDown, FiExternalLink, FiKey, FiShield } from 'react-icons/fi';
import type { C2Paper } from '@/data/fc-batch01/class-02/slide-types';
import { respondActivity, useActivityLive } from '@/lib/fc-batch01/activity-client';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { cn } from '@/lib/utils';

const SUB = 'Activity 03 · Research Detective';
const COLORS: Record<string, string> = { P1: '#0f766e', P2: '#d97706', P3: '#4f46e5' };

const HINTS: Record<string, string> = {
  area: 'e.g. AI for medical imaging',
  existing: 'What problem do all three papers try to solve?',
  methods: 'Which models, features, datasets and evaluation did they use?',
  findings: 'Main results (with numbers if you can)',
  limitations: 'What do the authors themselves say is missing or weak?',
  gap: 'What is still unexplored or not well answered?',
  verify: 'e.g. Google Scholar “Cited by” on P2 and P3, search string …',
  topic: 'A focused, researchable title',
  why: 'Who benefits, and why now?',
};

export default function DetectiveStudent({ slug, heading, papers }: { slug: string; heading: string; papers: C2Paper[] }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });

  if (!view?.gap) {
    return (
      <StudentShell heading={heading} sub={SUB}>
        <Loading error={error} />
      </StudentShell>
    );
  }

  const submitted = mine._matrix;
  return (
    <StudentShell heading={heading} sub={SUB} offline={offline}>
      {view.status === 'idle' ? (
        <Waiting text="Sit with your group. One person keeps this page open — the analysis form appears when the instructor starts the activity." />
      ) : (
        <div className="space-y-4">
          <CaseFile papers={papers} />
          {submitted ? (
            <Submitted values={submitted} view={view} papers={papers} />
          ) : (
            <Form slug={slug} token={token} view={view} offsetMs={offset.current} papers={papers} onDone={recordMine} />
          )}
        </div>
      )}
    </StudentShell>
  );
}

/* ------------------------------------------------------------------ */

function CaseFile({ papers }: { papers: C2Paper[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Card>
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">The case file · read these papers</p>
      <ul className="mt-2 space-y-2">
        {papers.map((p) => (
          <li key={p.id} className="rounded-xl border border-border">
            <button type="button" onClick={() => setOpen(open === p.id ? null : p.id)} className="flex w-full items-center gap-2 px-3 py-2 text-left">
              <span className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: COLORS[p.id] }}>
                {p.id}
              </span>
              <span className="flex-1 text-[13.5px] font-semibold">{p.short}</span>
              <FiChevronDown className={cn('h-4 w-4 text-foreground-subtle transition-transform', open === p.id && 'rotate-180')} />
            </button>
            {open === p.id && (
              <div className="space-y-1 border-t border-border px-3 py-2 text-[12.5px] text-foreground-muted">
                <p className="italic text-foreground">“{p.title}”</p>
                <p>
                  <b>Aim:</b> {p.objective}
                </p>
                <p>
                  <b>Data:</b> {p.data}
                </p>
                <p>
                  <b>Found:</b> {p.findings}
                </p>
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 font-semibold text-accent">
                  Read the paper (free) <FiExternalLink className="h-3 w-3" />
                </a>
                <p className="text-[11.5px]">Tip: limitations are usually in the Discussion or Conclusion.</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ------------------------------------------------------------------ */

type GapView = NonNullable<ReturnType<typeof useActivityLive>['view']>;

function draftKey(slug: string) {
  return `fc-batch01.draft.${slug}`;
}

function readDraft(slug: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(draftKey(slug)) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

function Form({
  slug,
  token,
  view,
  offsetMs,
  papers,
  onDone,
}: {
  slug: string;
  token: string;
  view: GapView;
  offsetMs: number;
  papers: C2Paper[];
  onDone: (itemId: string, values: Record<string, string>, v?: GapView) => void;
}) {
  // Rendered only after the live view has loaded (never during SSR),
  // so reading localStorage here is safe.
  const [values, setValues] = useState<Record<string, string>>(() => readDraft(slug));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const accepting = useAccepting(view, offsetMs);
  const fields = view.gap!.fields;

  useEffect(() => {
    try {
      localStorage.setItem(draftKey(slug), JSON.stringify(values));
    } catch {
      /* storage may be unavailable */
    }
  }, [slug, values]);

  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));
  const evOf = (k: string) => (values[`${k}__ev`] ?? '').split(',').filter(Boolean);
  const toggleEv = (k: string, id: string) => {
    const cur = evOf(k);
    set(`${k}__ev`, (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]).join(','));
  };

  const missing = [
    (values.name ?? '').trim().length < 2 ? 'group name' : null,
    ...fields.map((f) => ((values[f.key] ?? '').trim().length < 2 ? f.label : f.evidence && !evOf(f.key).length ? `evidence for “${f.label}”` : null)),
  ].filter(Boolean) as string[];

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      const v = await respondActivity(slug, { itemId: '_matrix', clientToken: token, payload: values });
      onDone('_matrix', values, v);
      try {
        localStorage.removeItem(draftKey(slug));
      } catch {
        /* ignore */
      }
    } catch (e) {
      if ((e as { status?: number }).status === 409) onDone('_matrix', values);
      else setErr(e instanceof Error ? e.message : 'Could not submit');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-serif text-xl leading-snug">Your group’s analysis</h1>
            <p className="mt-1 text-sm text-foreground-muted">One phone per group. Your draft is saved on this phone.</p>
          </div>
          <Countdown endsAt={view.windowEndsAt} offsetMs={offsetMs} active={view.status === 'live'} />
        </div>
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-danger/5 px-3 py-2 text-[12.5px] font-semibold leading-snug">
          <FiShield className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          No evidence, no gap: tick the paper(s) that support your limitations and your gap.
        </p>
        <label className="mt-3 block">
          <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">Group name</span>
          <input
            value={values.name ?? ''}
            maxLength={40}
            onChange={(e) => set('name', e.target.value)}
            placeholder="e.g. Team Sherlock"
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[15px] outline-none focus:border-accent!"
          />
        </label>
      </Card>

      {fields.map((f, i) => {
        const v = values[f.key] ?? '';
        return (
          <Card key={f.key} className={cn(f.evidence && 'border-highlight/40!')}>
            <label className="block">
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-[14px] font-bold">
                  <span className="mr-1 font-mono text-[12px] text-accent">{i + 1}.</span>
                  {f.label}
                </span>
                <span className={cn('font-mono text-[11px]', v.length > f.maxLength * 0.9 ? 'text-danger' : 'text-foreground-subtle')}>
                  {v.length}/{f.maxLength}
                </span>
              </span>
              <textarea
                value={v}
                maxLength={f.maxLength}
                rows={f.maxLength > 180 ? 3 : 2}
                onChange={(e) => set(f.key, e.target.value)}
                placeholder={HINTS[f.key] ?? ''}
                className="mt-2 w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-[14px] leading-snug outline-none focus:border-accent!"
              />
            </label>
            {f.evidence && (
              <div className="mt-2">
                <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-highlight">Evidence — which paper shows this?</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {papers.map((p) => {
                    const on = evOf(f.key).includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleEv(f.key, p.id)}
                        aria-pressed={on}
                        className={cn('rounded-full border-2 px-3 py-1.5 text-[12.5px] font-semibold transition-colors', on ? 'text-white' : 'border-border! text-foreground-muted')}
                        style={on ? { background: COLORS[p.id], borderColor: COLORS[p.id] } : undefined}
                      >
                        {on ? '✓ ' : ''}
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

      <div className="sticky bottom-3">
        {err && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
        <SubmitButton ready={!missing.length && accepting} busy={busy} onClick={send}>
          {!accepting
            ? view.status === 'ended'
              ? 'Activity finished'
              : 'Time’s up'
            : missing.length
              ? `Still needed: ${missing[0]}${missing.length > 1 ? ` (+${missing.length - 1})` : ''}`
              : 'Submit our analysis'}
        </SubmitButton>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */

function Submitted({ values, view, papers }: { values: Record<string, string>; view: GapView; papers: C2Paper[] }) {
  const gap = view.gap!;
  const verified = gap.cards.some((c) => c.verified && c.name === values.name && c.values.gap === values.gap);
  const chips = (k: string) =>
    (values[`${k}__ev`] ?? '')
      .split(',')
      .filter(Boolean)
      .map((id) => (
        <span key={id} className="rounded-full px-1.5 text-[10.5px] font-bold text-white" style={{ background: COLORS[id] }}>
          {id}
        </span>
      ));

  return (
    <>
      <Card className={cn(verified && 'border-accent!')}>
        <div className="flex items-center gap-3">
          {verified ? <FiAward className="h-8 w-8 text-accent" /> : <FiCheckCircle className="h-8 w-8 text-accent" />}
          <div>
            <h1 className="font-serif text-xl">{verified ? 'Evidence checked by your instructor!' : 'Analysis submitted ✓'}</h1>
            <p className="text-sm text-foreground-muted">
              {values.name} · be ready to present your gap and the evidence from {papers.length} papers.
            </p>
          </div>
        </div>
      </Card>
      <Card>
        {gap.fields.map((f) => (
          <div key={f.key} className="border-b border-border py-2 last:border-0">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">
              {f.label} {f.evidence && chips(f.key)}
            </p>
            <p className={cn('mt-0.5 text-[14px] leading-snug', f.key === 'gap' && 'font-semibold')}>{values[f.key]}</p>
          </div>
        ))}
      </Card>
      {gap.modelAnswer && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-highlight/50!">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-highlight">
              <FiKey className="h-3.5 w-3.5" /> Instructor’s answer key
            </p>
            <ul className="mt-2 space-y-2.5">
              {gap.modelAnswer.map((m) => (
                <li key={m.gap} className="text-[13px] leading-snug">
                  <p className="font-bold">
                    {m.gap} <span className="font-normal text-highlight">· {m.type}</span>
                  </p>
                  <p className="text-foreground-muted">{m.evidence}</p>
                </li>
              ))}
            </ul>
          </Card>
        </motion.div>
      )}
    </>
  );
}
