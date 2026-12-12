// src/components/fc-batch01/live/students/class-04/BuilderStudent.tsx
'use client';

// Activity 02 on the phone: one phone per group plans an ML experiment on a
// real dataset in eight short steps. The draft is kept in this browser so a
// refresh does not lose the group's work.

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiCheck, FiCheckCircle, FiChevronLeft, FiChevronRight, FiDatabase, FiX } from 'react-icons/fi';
import { useActivityLive } from '@/lib/fc-batch01/activity-client';
import { builderData, splitMulti, type ExperimentBuilderData, type ExperimentDatasetView } from '@/data/fc-batch01/class-04/live-types';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { useSubmit } from './useSubmit';
import { cn } from '@/lib/utils';

const SUB = 'Activity 02 · Dataset → Evaluation';
const ITEM = '_plan';

type Draft = Record<string, string>;

export default function BuilderStudent({ slug, heading }: { slug: string; heading: string }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });
  const accepting = useAccepting(view, offset.current);
  const d = builderData(view);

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
        <Waiting text="Get into groups of 3–5. One phone per group — you will plan a complete ML experiment on a real dataset." />
      </StudentShell>
    );
  }
  const sent = mine[ITEM];
  return (
    <StudentShell heading={heading} sub={SUB} offline={offline}>
      {sent ? (
        <Submitted data={d} values={sent} />
      ) : (
        <PlanForm
          slug={slug}
          token={token}
          data={d}
          accepting={accepting}
          endsAt={view.windowEndsAt}
          offsetMs={offset.current}
          live={view.status === 'live'}
          recordMine={recordMine}
        />
      )}
    </StudentShell>
  );
}

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */

const STEPS = ['Group & dataset', 'Problem', 'Structure', 'Features & label', 'Quality', 'Preprocessing', 'Split', 'Metric', 'Risks', 'Review'];

function PlanForm({
  slug,
  token,
  data,
  accepting,
  endsAt,
  offsetMs,
  live,
  recordMine,
}: {
  slug: string;
  token: string;
  data: ExperimentBuilderData;
  accepting: boolean;
  endsAt: string | null;
  offsetMs: number;
  live: boolean;
  recordMine: Parameters<typeof useSubmit>[3];
}) {
  const storeKey = `fc4-plan:${slug}`;
  const [draft, setDraft] = useState<Draft>(() => {
    try {
      return JSON.parse(localStorage.getItem(storeKey) ?? '{}') as Draft;
    } catch {
      return {};
    }
  });
  const [step, setStep] = useState(0);
  const { submit, busy, error } = useSubmit(slug, token, ITEM, recordMine);

  useEffect(() => {
    try {
      localStorage.setItem(storeKey, JSON.stringify(draft));
    } catch {
      /* private mode */
    }
  }, [draft, storeKey]);

  const ds = data.datasets.find((x) => x.id === draft.dataset);
  const set = (k: string, v: string) => setDraft((p) => ({ ...p, [k]: v }));
  const toggle = (k: string, id: string) => {
    const cur = splitMulti(draft[k]);
    set(k, (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]).join('|'));
  };
  const okStep = [
    (draft.name ?? '').trim().length >= 2 && Boolean(ds),
    (draft.problem ?? '').trim().length >= 5,
    Boolean(draft.rows),
    Boolean(draft.label) && splitMulti(draft.features).length >= 2,
    splitMulti(draft.issues).length >= 1,
    splitMulti(draft.prep).length >= 1,
    Boolean(draft.split),
    Boolean(draft.metric) && (draft.metricWhy ?? '').trim().length >= 3,
    splitMulti(draft.risks).length >= 1,
    true,
  ];
  const allOk = okStep.slice(0, 9).every(Boolean);

  const send = async () => {
    const ok = await submit({ ...draft, name: (draft.name ?? '').trim() });
    if (ok) {
      try {
        localStorage.removeItem(storeKey);
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <div className="space-y-3">
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold">
            Step {step + 1}/{STEPS.length} · {STEPS[step]}
          </p>
          <Countdown endsAt={endsAt} offsetMs={offsetMs} active={live} />
        </div>
        <div className="mt-2 flex gap-1">
          {STEPS.map((s, i) => (
            <button
              key={s}
              type="button"
              aria-label={s}
              onClick={() => (i === 0 || okStep.slice(0, i).every(Boolean)) && setStep(i)}
              className={cn('h-1.5 flex-1 rounded-full', i === step ? 'bg-accent' : okStep[i] && i < 9 ? 'bg-[#2F7D62]' : 'bg-surface-muted')}
            />
          ))}
        </div>
      </Card>

      {ds && step > 0 && <DatasetInfo ds={ds} />}

      <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
        <Card>
          {step === 0 && (
            <div className="space-y-3">
              <Field label="Group name">
                <input value={draft.name ?? ''} onChange={(e) => set('name', e.target.value)} maxLength={40} className="w-full rounded-xl border border-border bg-background px-3 py-2.5" placeholder="e.g. Team Gradient" />
              </Field>
              <Field label="Choose one dataset">
                <div className="space-y-2">
                  {data.datasets.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => setDraft((p) => (p.dataset === x.id ? p : { name: p.name ?? '', dataset: x.id }))}
                      className={cn('block w-full rounded-xl border-2 p-3 text-left', draft.dataset === x.id ? 'border-accent! bg-accent-soft' : 'border-border')}
                    >
                      <span className="text-[11px] font-bold uppercase tracking-wider text-accent">{x.label}</span>
                      <span className="block font-semibold">{x.title}</span>
                      <span className="block text-[12.5px] text-foreground-muted">{x.task}</span>
                    </button>
                  ))}
                </div>
              </Field>
            </div>
          )}
          {step === 1 && (
            <Field label="1 · What research problem are you trying to solve?" hint={ds?.task}>
              <textarea value={draft.problem ?? ''} onChange={(e) => set('problem', e.target.value)} maxLength={160} rows={3} className="w-full rounded-xl border border-border bg-background px-3 py-2.5" placeholder="One sentence, in your own words" />
            </Field>
          )}
          {step === 2 && ds && (
            <Field label="2 · Explore the structure: how many rows (observations) does it have?" hint="Use the dataset card above.">
              <Choices options={ds.rowOptions.map((r) => ({ id: r, label: r }))} value={draft.rows} onPick={(v) => set('rows', v)} cols={2} />
            </Field>
          )}
          {step === 3 && ds && (
            <div className="space-y-4">
              <Field label="3a · Which column is the label (y)?">
                <select value={draft.label ?? ''} onChange={(e) => set('label', e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2.5">
                  <option value="">Choose…</option>
                  {ds.labelOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="3b · Pick the features (X) you would use" hint="At least two. Think: would this be known at prediction time?">
                <div className="flex flex-wrap gap-1.5">
                  {ds.columns.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggle('features', c)}
                      className={cn('rounded-full border px-2.5 py-1 font-mono text-[11.5px]', splitMulti(draft.features).includes(c) ? 'border-accent! bg-accent text-white' : 'border-border')}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => set('features', ds.columns.filter((c) => c !== ds.labelColumn).join('|'))} className="mt-2 text-[12px] font-semibold text-accent">
                  Select all except {ds.labelColumn}
                </button>
              </Field>
            </div>
          )}
          {step === 4 && ds && (
            <Field label="4 · Which data-quality issues could this dataset have?" hint="Tick all you believe are real.">
              <Multi options={ds.issues} value={draft.issues} onToggle={(id) => toggle('issues', id)} />
            </Field>
          )}
          {step === 5 && (
            <Field label="5 · Which preprocessing steps are needed?">
              <Multi options={data.prep} value={draft.prep} onToggle={(id) => toggle('prep', id)} />
            </Field>
          )}
          {step === 6 && (
            <Field label="6 · How will you split the data?">
              <Choices options={data.splits} value={draft.split} onPick={(v) => set('split', v)} />
            </Field>
          )}
          {step === 7 && (
            <div className="space-y-3">
              <Field label="7 · Main evaluation metric">
                <Choices options={data.metrics} value={draft.metric} onPick={(v) => set('metric', v)} cols={2} />
              </Field>
              <Field label="Why this metric?">
                <input value={draft.metricWhy ?? ''} onChange={(e) => set('metricWhy', e.target.value)} maxLength={140} className="w-full rounded-xl border border-border bg-background px-3 py-2.5" placeholder="Which error is more costly here?" />
              </Field>
            </div>
          )}
          {step === 8 && (
            <div className="space-y-3">
              <Field label="8 · What could make your results unreliable?">
                <Multi options={data.risks} value={draft.risks} onToggle={(id) => toggle('risks', id)} />
              </Field>
              <Field label="How should the results be interpreted? (optional)">
                <input value={draft.interpret ?? ''} onChange={(e) => set('interpret', e.target.value)} maxLength={160} className="w-full rounded-xl border border-border bg-background px-3 py-2.5" placeholder="e.g. compare with a baseline on the test set" />
              </Field>
            </div>
          )}
          {step === 9 && ds && (
            <div className="space-y-1.5 text-sm">
              <p className="font-bold">
                {draft.name} · {ds.title}
              </p>
              <Row k="Problem" v={draft.problem} />
              <Row k="Rows" v={draft.rows} />
              <Row k="Label" v={ds.labelOptions.find((o) => o.id === draft.label)?.label} />
              <Row k="Features" v={splitMulti(draft.features).join(', ')} />
              <Row k="Issues" v={splitMulti(draft.issues).map((id) => ds.issues.find((i) => i.id === id)?.label).join(' · ')} />
              <Row k="Preprocess" v={splitMulti(draft.prep).map((id) => data.prep.find((p) => p.id === id)?.label).join(' · ')} />
              <Row k="Split" v={data.splits.find((s) => s.id === draft.split)?.label} />
              <Row k="Metric" v={`${data.metrics.find((m) => m.id === draft.metric)?.label ?? ''} — ${draft.metricWhy ?? ''}`} />
              <Row k="Risks" v={splitMulti(draft.risks).map((id) => data.risks.find((r) => r.id === id)?.label).join(' · ')} />
            </div>
          )}
        </Card>
      </motion.div>

      <div className="sticky bottom-3 space-y-2">
        {error && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        {step < 9 ? (
          <div className="flex gap-2">
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)} className="flex items-center gap-1 rounded-xl border border-border bg-surface px-4 py-3.5 text-sm font-semibold">
                <FiChevronLeft className="h-4 w-4" /> Back
              </button>
            )}
            <button
              type="button"
              disabled={!okStep[step]}
              onClick={() => setStep(step + 1)}
              className={cn('flex flex-1 items-center justify-center gap-1 rounded-xl py-3.5 text-[15px] font-semibold', okStep[step] ? 'bg-accent text-white' : 'bg-surface-muted text-foreground-subtle')}
            >
              Next <FiChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(8)} className="flex items-center gap-1 rounded-xl border border-border bg-surface px-4 py-3.5 text-sm font-semibold">
              <FiChevronLeft className="h-4 w-4" /> Back
            </button>
            <div className="flex-1">
              <SubmitButton ready={accepting && allOk} busy={busy} onClick={() => void send()}>
                {accepting ? 'Submit our plan' : 'Time’s up'}
              </SubmitButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* After submitting                                                    */
/* ------------------------------------------------------------------ */

function Submitted({ data, values }: { data: ExperimentBuilderData; values: Record<string, string> }) {
  const plan = data.plans.find((p) => p.name === values.name && p.dataset === values.dataset && p.values.problem === values.problem);
  const ds = data.datasets.find((x) => x.id === values.dataset);
  return (
    <div className="space-y-3">
      <Card>
        <p className="flex items-center gap-2 font-serif text-xl">
          <FiCheckCircle className="h-5 w-5 text-accent" /> Plan submitted
        </p>
        <p className="mt-1 text-sm text-foreground-muted">
          {data.keyRevealed ? 'The expert check is in:' : 'Get ready to present — the instructor will show the expert check soon.'}
        </p>
        {plan?.score !== undefined && plan.checks && (
          <div className="mt-3">
            <p className="font-serif text-3xl text-accent">{plan.score}%</p>
            <ul className="mt-2 space-y-1">
              {data.checks.map((c) => (
                <li key={c.id} className="flex items-center gap-2 text-sm">
                  {plan.checks?.[c.id] ? <FiCheck className="h-4 w-4 text-[#2F7D62]" /> : <FiX className="h-4 w-4 text-[#B0574A]" />}
                  {c.label}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
      {ds?.key && (
        <Card>
          <p className="text-xs font-bold uppercase tracking-wider text-accent">Expert notes · {ds.title}</p>
          <ul className="mt-2 space-y-2 text-sm">
            {ds.key.notes.map((n) => (
              <li key={n} className="rounded-lg bg-surface-muted px-3 py-2">
                {n}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function DatasetInfo({ ds }: { ds: ExperimentDatasetView }) {
  const [open, setOpen] = useState(false);
  return (
    <Card className="p-3.5">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 text-left">
        <FiDatabase className="h-4 w-4 text-accent" />
        <span className="flex-1 text-sm font-semibold">{ds.title}</span>
        <span className="text-xs text-accent">{open ? 'Hide' : 'Dataset card'}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-2 text-[12.5px]">
          <ul className="list-disc pl-4 text-foreground-muted">
            {ds.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <p className="font-semibold">Columns ({ds.columns.length})</p>
          <p className="font-mono text-[11px] leading-relaxed text-foreground-muted">{ds.columns.join(', ')}</p>
          {ds.sample.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="font-mono text-[11px]">
                <thead className="bg-surface-muted">
                  <tr>
                    {ds.columns.map((c) => (
                      <th key={c} className="px-2 py-1 text-left">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ds.sample.map((r, i) => (
                    <tr key={i} className="border-t border-border">
                      {r.map((v, j) => (
                        <td key={j} className="px-2 py-1">
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-[11px] text-foreground-subtle">Source: {ds.source}</p>
        </div>
      )}
    </Card>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-sm font-bold">{label}</p>
      {hint && <p className="mt-0.5 text-[12px] text-foreground-muted">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Choices({ options, value, onPick, cols = 1 }: { options: { id: string; label: string }[]; value?: string; onPick: (v: string) => void; cols?: 1 | 2 }) {
  return (
    <div className={cn('grid gap-1.5', cols === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
      {options.map((o) => (
        <button key={o.id} type="button" onClick={() => onPick(o.id)} className={cn('rounded-xl border-2 px-3 py-2.5 text-left text-sm', value === o.id ? 'border-accent! bg-accent-soft font-semibold' : 'border-border')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Multi({ options, value, onToggle }: { options: { id: string; label: string }[]; value?: string; onToggle: (id: string) => void }) {
  const on = splitMulti(value);
  return (
    <div className="space-y-1.5">
      {options.map((o) => (
        <button key={o.id} type="button" onClick={() => onToggle(o.id)} className={cn('flex w-full items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 text-left text-sm', on.includes(o.id) ? 'border-accent! bg-accent-soft' : 'border-border')}>
          <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border', on.includes(o.id) ? 'border-accent bg-accent text-white' : 'border-border')}>
            {on.includes(o.id) && <FiCheck className="h-3.5 w-3.5" />}
          </span>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Row({ k, v }: { k: string; v?: string }) {
  return (
    <p className="rounded-lg bg-surface-muted px-3 py-1.5">
      <span className="mr-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground-subtle">{k}</span>
      {v || '—'}
    </p>
  );
}
