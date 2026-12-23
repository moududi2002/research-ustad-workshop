// src/components/fc-batch01/admin/ActivitySettingsBox.tsx
//
// Classroom Management: settings and results of the activities that have
// settings (kinds "survey" and "card-wall").
'use client';

import type { ActivityAdminView, ActivitySettings } from '@/data/fc-batch01/live/activity-types';
import { surveyData } from '@/data/usa-undergrad/live-types';
import { SettingRow } from './SettingRow';

export function ActivitySettingsBox({
  view,
  busy,
  onChange,
}: {
  view: ActivityAdminView;
  busy: boolean;
  onChange: (patch: Partial<ActivitySettings>) => void;
}) {
  const s = view.settings;
  if (!s) return null;
  const wall = view.kind === 'card-wall';
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <h2 className="font-serif text-lg">Settings</h2>
      <div className="mt-1 divide-y divide-border">
        <SettingRow label="Answer by phone" hint="Off: the slide stays, without the QR code. Turning it off ends the activity; answers are kept." on={s.enabled} busy={busy} onChange={(enabled) => onChange({ enabled })} />
        <SettingRow
          label="Show answers while students are writing"
          hint="Off: the slide shows them when the time is up, so nobody follows the crowd."
          on={s.results === 'live'}
          busy={busy}
          onChange={(on) => onChange({ results: on ? 'live' : 'after' })}
        />
        {wall && (
          <SettingRow label="Approve before showing" hint="New cards stay hidden until you show them from the list below." on={s.approveFirst} busy={busy} onChange={(approveFirst) => onChange({ approveFirst })} />
        )}
        <SettingRow label="More control for the teacher" hint="The teacher of this session may also stop answers from the slide." on={s.teacherControl} busy={busy} onChange={(teacherControl) => onChange({ teacherControl })} />
      </div>
    </section>
  );
}

export function SurveyResultsBox({ view }: { view: ActivityAdminView }) {
  const d = surveyData(view);
  if (!d) return null;
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <h2 className="font-serif text-lg">Results from {d.submissions} students</h2>
      <div className="mt-3 grid gap-6 md:grid-cols-2">
        {d.questions.map((q) => (
          <div key={q.id}>
            <p className="text-sm font-semibold">{q.label}</p>
            <ul className="mt-2 space-y-2">
              {q.options.map((o) => (
                <li key={o.id} className="text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-foreground-muted">{o.label}</span>
                    <span className="shrink-0 font-semibold tabular-nums">{o.count} ({o.pct}%)</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${o.pct}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
