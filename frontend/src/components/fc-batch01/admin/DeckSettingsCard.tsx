// src/components/fc-batch01/admin/DeckSettingsCard.tsx
//
// Classroom Management: slide settings of a course that has them — which
// slides are shown, motion, the slide clock and the student PDF. Each change
// is saved at once; an open deck uses it after a reload.
'use client';

import { useEffect, useState } from 'react';
import { classroomCourse, classroomUpdateDeck, type ClassroomDeck } from '@/lib/class/classClassroomApi';
import { apiError } from '@/lib/class/classApi';
import type { DeckSlideInfo } from '@/components/usa-undergrad/adminTabs';
import { cn } from '@/lib/utils';
import { SettingRow } from './SettingRow';

export default function DeckSettingsCard({
  courseKey,
  slides,
  onSaved,
}: {
  courseKey: string;
  slides: DeckSlideInfo[];
  onSaved: () => void;
}) {
  const [deck, setDeck] = useState<ClassroomDeck | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    classroomCourse(courseKey)
      .then((v) => (v.deck ? setDeck(v.deck) : setError('Slide settings need the new backend version.')))
      .catch((e) => setError(apiError(e, 'Could not load the slide settings.')));
  }, [courseKey]);

  const save = async (patch: Partial<ClassroomDeck>) => {
    setBusy(true);
    setError('');
    try {
      setDeck(await classroomUpdateDeck(courseKey, patch));
      onSaved();
    } catch (e) {
      setError(apiError(e, 'Could not save. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const hidden = new Set(deck?.hiddenSlides ?? []);
  const shown = slides.filter((s) => !hidden.has(s.id));
  const toggle = (id: string) => {
    const next = new Set(hidden);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    void save({ hiddenSlides: slides.filter((s) => next.has(s.id)).map((s) => s.id) });
  };

  return (
    <section className="mb-8 rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-foreground">Slide settings</h2>
        {deck && (
          <p className="text-sm text-foreground-muted">
            {shown.length} of {slides.length} slides, {shown.reduce((a, s) => a + s.minutes, 0)} min
          </p>
        )}
      </div>
      <p className="mt-1 text-xs text-foreground-subtle">Saved at once. Reload the slides if they are already open.</p>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {!deck && !error && <p className="mt-3 text-sm text-foreground-subtle">Loading…</p>}

      {deck && (
        <>
          <div className="mt-4 divide-y divide-border">
            <SettingRow label="Slide animations" hint="Turn off if the projector or the shared screen is slow." on={deck.motion === 'full'} busy={busy} onChange={(on) => void save({ motion: on ? 'full' : 'calm' })} />
            <SettingRow label="Time on each slide" hint="Shows the time spent and the planned minutes in the control bar." on={deck.slideTimer} busy={busy} onChange={(on) => void save({ slideTimer: on })} />
            <SettingRow label="PDF for students" hint="Enrolled students can download the slides after the session." on={deck.studentPdf} busy={busy} onChange={(on) => void save({ studentPdf: on })} />
          </div>

          <details className="mt-4 rounded-xl border border-border">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-foreground">Choose which slides to show</summary>
            <ol className="grid gap-x-6 border-t border-border px-4 py-2 sm:grid-cols-2">
              {slides.map((s, i) => {
                const on = !hidden.has(s.id);
                return (
                  <li key={s.id}>
                    <label className={cn('flex min-h-[40px] items-center gap-3 text-sm', on ? 'text-foreground' : 'text-foreground-subtle line-through')}>
                      <input type="checkbox" checked={on} disabled={busy || s.fixed} onChange={() => toggle(s.id)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
                      <span className="w-5 text-right tabular-nums text-foreground-subtle">{i + 1}</span>
                      <span className="flex-1">{s.label}</span>
                      <span className="text-xs text-foreground-subtle">{s.minutes} min</span>
                    </label>
                  </li>
                );
              })}
            </ol>
          </details>
        </>
      )}
    </section>
  );
}
