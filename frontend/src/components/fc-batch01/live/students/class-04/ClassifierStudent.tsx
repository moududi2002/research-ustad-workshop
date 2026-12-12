// src/components/fc-batch01/live/students/class-04/ClassifierStudent.tsx
'use client';

// Activity 01 on the phone: label each link Phishing / Legitimate, one at a
// time. After the presenter reveals the truth, the phone shows this
// student's own confusion matrix and metrics.

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiAlertTriangle, FiCheckCircle, FiChevronLeft } from 'react-icons/fi';
import { useActivityLive } from '@/lib/fc-batch01/activity-client';
import { classifierData, metricsOf, type Matrix } from '@/data/fc-batch01/class-04/live-types';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { useSubmit } from './useSubmit';
import { cn } from '@/lib/utils';

const ITEM = '_classify';

/** Wording of the phone page — Class 04 defaults; other classes pass their own. */
export interface ClassifierCopy {
  sub: string;
  waiting: string;
  title: string;
  intro: string;
  /** what one item is called, e.g. “Link” or “Reference” */
  unit: string;
  /** monospace for URLs, normal text for references */
  mono: boolean;
}
const DEFAULT_COPY: ClassifierCopy = {
  sub: 'Activity 01 · You Are the Model',
  waiting: 'You will be the model: decide whether each link is phishing or legitimate.',
  title: 'Phishing or legitimate?',
  intro: 'UstadBank is a fictional bank. Look closely at each link.',
  unit: 'Link',
  mono: true,
};

export default function ClassifierStudent({ slug, heading, copy }: { slug: string; heading: string; copy?: Partial<ClassifierCopy> }) {
  const c = { ...DEFAULT_COPY, ...copy };
  const SUB = c.sub;
  const textCls = c.mono ? 'break-all font-mono' : 'break-words';
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });
  const accepting = useAccepting(view, offset.current);
  const { submit, busy, error: sendError } = useSubmit(slug, token, ITEM, recordMine);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [at, setAt] = useState(0);
  const d = classifierData(view);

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
        <Waiting text={c.waiting} />
      </StudentShell>
    );
  }

  const sent = mine[ITEM];
  const total = d.items.length;
  const pos = d.positive;
  const neg = d.negative;

  if (sent) {
    const m: Matrix = { tp: 0, fp: 0, fn: 0, tn: 0 };
    for (const it of d.items) {
      if (!it.truth) continue;
      const said = sent[it.id] === pos.id;
      const is = it.truth === pos.id;
      if (said && is) m.tp += 1;
      else if (said) m.fp += 1;
      else if (is) m.fn += 1;
      else m.tn += 1;
    }
    const v = metricsOf(m);
    const revealed = d.items.filter((i) => i.truth).length;
    return (
      <StudentShell heading={heading} sub={SUB} offline={offline}>
        <div className="space-y-3">
          <Card>
            <p className="flex items-center gap-2 font-serif text-xl">
              <FiCheckCircle className="h-5 w-5 text-accent" /> Submitted
            </p>
            <p className="mt-1 text-sm text-foreground-muted">
              {revealed ? `${revealed} of ${total} ${c.unit.toLowerCase()}s revealed — this is you as a classifier:` : 'Wait for the instructor to reveal the answers.'}
            </p>
            {revealed > 0 && (
              <>
                <div className="mt-3 grid grid-cols-2 gap-1.5 text-center">
                  {[
                    ['TP', m.tp, true],
                    ['FN', m.fn, false],
                    ['FP', m.fp, false],
                    ['TN', m.tn, true],
                  ].map(([k, n, good]) => (
                    <div key={String(k)} className={cn('rounded-xl py-2', good ? 'bg-[#2F7D62]/10' : 'bg-[#B0574A]/10')}>
                      <p className="text-[11px] font-bold">{k}</p>
                      <p className="font-serif text-2xl">{n}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
                  {(
                    [
                      ['Accuracy', v.accuracy],
                      ['Precision', v.precision],
                      ['Recall', v.recall],
                      ['F1', v.f1],
                    ] as const
                  ).map(([k, n]) => (
                    <div key={k} className="rounded-lg bg-surface-muted py-1.5">
                      <p className="text-[10.5px] font-semibold text-foreground-subtle">{k}</p>
                      <p className="font-mono text-sm font-bold">{n.toFixed(2)}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11.5px] text-foreground-subtle">Positive class = {pos.label}.</p>
              </>
            )}
          </Card>
          {d.items.map((it, i) => {
            const said = sent[it.id];
            const ok = it.truth ? said === it.truth : null;
            return (
              <Card key={it.id} className="p-3.5">
                <p className={cn(textCls, 'text-[13px]')}>
                  <span className="mr-1 text-foreground-subtle">{i + 1}.</span>
                  {it.text}
                </p>
                <p className="mt-1 text-[12.5px] text-foreground-muted">
                  You said <b>{said === pos.id ? pos.label : neg.label}</b> · {it.positivePct}% of class said {pos.label}
                </p>
                {it.truth && (
                  <p className={cn('mt-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px]', ok ? 'bg-accent-soft' : 'bg-danger/10')}>
                    {ok ? '✓' : '✗'} <b>{it.truth === pos.id ? pos.label : neg.label}</b> — {it.cue}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      </StudentShell>
    );
  }

  const done = d.items.every((it) => answers[it.id]);
  const item = d.items[Math.min(at, total - 1)];
  const choose = (choice: string) => {
    setAnswers((a) => ({ ...a, [item.id]: choice }));
    if (at < total) setAt(at + 1);
  };

  return (
    <StudentShell heading={heading} sub={SUB} offline={offline}>
      <div className="space-y-3">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-serif text-xl">{c.title}</h1>
              <p className="mt-1 text-sm text-foreground-muted">{c.intro}</p>
            </div>
            <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />
          </div>
          <div className="mt-3 flex gap-1">
            {d.items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                onClick={() => setAt(i)}
                aria-label={`${c.unit} ${i + 1}`}
                className={cn('h-2 flex-1 rounded-full', answers[it.id] === pos.id ? 'bg-[#B0574A]' : answers[it.id] ? 'bg-[#2F7D62]' : i === at ? 'bg-accent' : 'bg-surface-muted')}
              />
            ))}
          </div>
        </Card>

        {at < total ? (
          <motion.div key={at} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }}>
            <Card>
              <p className="text-xs font-bold uppercase tracking-wider text-foreground-subtle">
                {c.unit} {at + 1} of {total}
              </p>
              <p className={cn(textCls, 'mt-3 rounded-xl bg-surface-muted px-3 py-4 text-[15px] leading-relaxed')}>{item.text}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!accepting}
                  onClick={() => choose(pos.id)}
                  className={cn('flex flex-col items-center gap-1 rounded-xl border-2 py-4 font-semibold', answers[item.id] === pos.id ? 'border-[#B0574A]! bg-[#B0574A]/10' : 'border-border')}
                >
                  <FiAlertTriangle className="h-5 w-5 text-[#B0574A]" /> {pos.label}
                </button>
                <button
                  type="button"
                  disabled={!accepting}
                  onClick={() => choose(neg.id)}
                  className={cn('flex flex-col items-center gap-1 rounded-xl border-2 py-4 font-semibold', answers[item.id] === neg.id ? 'border-[#2F7D62]! bg-[#2F7D62]/10' : 'border-border')}
                >
                  <FiCheckCircle className="h-5 w-5 text-[#2F7D62]" /> {neg.label}
                </button>
              </div>
              {at > 0 && (
                <button type="button" onClick={() => setAt(at - 1)} className="mt-3 inline-flex items-center gap-1 text-sm text-foreground-muted">
                  <FiChevronLeft className="h-4 w-4" /> Previous
                </button>
              )}
            </Card>
          </motion.div>
        ) : (
          <Card>
            <p className="text-sm font-bold">Check your answers</p>
            <ul className="mt-2 space-y-1.5">
              {d.items.map((it, i) => (
                <li key={it.id}>
                  <button type="button" onClick={() => setAt(i)} className="flex w-full items-center gap-2 rounded-lg bg-surface-muted px-2.5 py-1.5 text-left">
                    <span className={cn('flex-1 truncate text-[12px]', c.mono && 'font-mono')}>{it.text}</span>
                    <span className={cn('text-[11px] font-bold', answers[it.id] === pos.id ? 'text-[#B0574A]' : 'text-[#2F7D62]')}>
                      {answers[it.id] === pos.id ? pos.label : neg.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <div className="sticky bottom-3">
          {sendError && <p className="mb-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{sendError}</p>}
          <SubmitButton ready={accepting && done} busy={busy} onClick={() => void submit(answers)}>
            {!accepting ? 'Time’s up' : done ? 'Submit my labels' : `${Object.keys(answers).length} / ${total} labelled`}
          </SubmitButton>
        </div>
      </div>
    </StudentShell>
  );
}
