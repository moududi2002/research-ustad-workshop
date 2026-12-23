// src/components/usa-undergrad/live/SurveyStudent.tsx — phone page of a survey (Activity 1 and 2)
'use client';

import { useState } from 'react';
import { FiCheckCircle } from 'react-icons/fi';
import { useActivityLive } from '@/lib/fc-batch01/activity-client';
import {
  Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting,
} from '@/components/fc-batch01/live/students/StudentShell';
import { useSubmit } from '@/components/fc-batch01/live/students/class-04/useSubmit';
import type { UsaActivity } from '@/data/usa-undergrad/activities';
import { surveyData } from '@/data/usa-undergrad/live-types';
import { cn } from '@/lib/utils';
import { TurnedOff, USA_SHELL } from './student-kit';

const ITEM = '_survey';

/** What the answers mean for the university search (Activity 2). */
function searchPlan(a: Record<string, string>): string[] {
  const out: string[] = [];
  out.push(
    a.major === 'unsure'
      ? 'Look for universities where you can choose your major later.'
      : 'Search for universities that offer your major, then read the program page.',
  );
  if (a.english === 'yes') out.push('Compare your English score with each university’s minimum.');
  else out.push('Check which English tests each university accepts, and book a date.');
  if (a.budget === 'b0') out.push('Talk to your family about a yearly budget before you shortlist.');
  else if (a.budget === 'b1' || a.budget === 'b2') out.push('Put universities with strong aid for international students first.');
  else out.push('Compare the remaining cost, not only the tuition fee.');
  if (a.aid === 'merit') out.push('Look for merit scholarships and their deadlines.');
  else if (a.aid === 'need') out.push('Check if need-based aid is open to international students.');
  else out.push('Look at both merit scholarships and need-based aid.');
  return out;
}

export default function SurveyStudent({ activity, plan }: { activity: UsaActivity; plan?: boolean }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(activity.slug, { enabled: Boolean(token), clientToken: token });
  const accepting = useAccepting(view, offset.current);
  const { submit, busy, error: sendError } = useSubmit(activity.slug, token, ITEM, recordMine);
  const [vals, setVals] = useState<Record<string, string>>({});
  const d = surveyData(view);
  const shell = { ...USA_SHELL, sub: activity.label, offline };

  if (!view || !d) return <StudentShell {...shell} offline={false}><Loading error={error} /></StudentShell>;
  if (view.settings?.enabled === false) return <StudentShell {...shell}><TurnedOff /></StudentShell>;

  const sent = mine[ITEM];
  if (sent) {
    return (
      <StudentShell {...shell}>
        <div className="space-y-3">
          <Card>
            <p className="flex items-center gap-2 font-serif text-xl font-bold">
              <FiCheckCircle className="h-5 w-5 shrink-0 text-accent" /> Sent. Look at the big screen!
            </p>
            <p className="mt-1 text-[15px] text-foreground-muted">{d.submissions} {d.submissions === 1 ? 'student has' : 'students have'} answered.</p>
          </Card>
          {plan && (
            <Card>
              <h1 className="font-serif text-xl">Your search strategy</h1>
              <ul className="mt-3 space-y-2.5">
                {searchPlan(sent).map((s, i) => (
                  <li key={s} className="flex gap-3 text-[15px] leading-relaxed">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13px] text-foreground-subtle">Take a screenshot to keep it.</p>
            </Card>
          )}
          <Card>
            <dl className="space-y-3">
              {d.questions.map((q) => (
                <div key={q.id}>
                  <dt className="text-[13px] text-foreground-subtle">{q.label}</dt>
                  <dd className="text-[15px] font-semibold">{q.options.find((o) => o.id === sent[q.id])?.label}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </StudentShell>
    );
  }
  if (view.status === 'idle') {
    return <StudentShell {...shell}><Waiting text="The question appears here when the host starts it. Keep this page open." /></StudentShell>;
  }

  const left = d.questions.filter((q) => !vals[q.id]).length;
  return (
    <StudentShell {...shell}>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[15px] text-foreground-muted">Your answers are anonymous. Only the totals are shown.</p>
          <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />
        </div>
        {d.questions.map((q) => (
          <Card key={q.id} className="p-4">
            <fieldset disabled={!accepting}>
              <legend className="font-serif text-[19px] font-bold leading-snug">{q.label}</legend>
              <div className="mt-3 space-y-2">
                {q.options.map((o) => {
                  const on = vals[q.id] === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setVals((v) => ({ ...v, [q.id]: o.id }))}
                      className={cn('flex min-h-[48px] w-full items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left text-[15px] leading-snug', on ? 'border-accent! bg-accent-soft font-semibold' : 'border-border')}
                    >
                      <span className={cn('h-5 w-5 shrink-0 rounded-full border-2', on ? 'border-[6px] border-accent!' : 'border-foreground-subtle!')} />
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </Card>
        ))}
        <div className="sticky bottom-3">
          {sendError && <p role="alert" className="mb-2 rounded-lg bg-surface px-3 py-2 text-sm font-semibold text-danger">{sendError}</p>}
          <SubmitButton ready={accepting && left === 0} busy={busy} onClick={() => void submit(vals)}>
            {!accepting ? 'Time is up' : left === 0 ? 'Send my answer' : d.questions.length === 1 ? 'Choose one' : `${left} left to answer`}
          </SubmitButton>
        </div>
      </div>
    </StudentShell>
  );
}
