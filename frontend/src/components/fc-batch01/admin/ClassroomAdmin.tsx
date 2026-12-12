// src/components/fc-batch01/admin/ClassroomAdmin.tsx
//
// Classroom Management (LMS admin): the old /admin/fc-batch01 panel of the
// class site — each class's live ice-breaker and activities — plus which
// LMS class (routine) each slide deck belongs to.
'use client';

import { useEffect, useState } from 'react';
import IcebreakerAdmin from '@/components/fc-batch01/admin/IcebreakerAdmin';
import ActivityAdmin from '@/components/fc-batch01/admin/ActivityAdmin';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { classroomCourse, type ClassroomCourseView } from '@/lib/class/classClassroomApi';
import { apiError } from '@/lib/class/classApi';
import { cn } from '@/lib/utils';
import type { Tab } from './classTabs';

const dhaka = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('en-GB', {
        timeZone: 'Asia/Dhaka',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '—';

function ClassMapping() {
  const [view, setView] = useState<ClassroomCourseView | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    classroomCourse('fc-batch01')
      .then(setView)
      .catch((e) => setError(apiError(e, 'Could not load the classes.')));
  }, []);

  return (
    <section className="mb-8 rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-lg font-semibold text-foreground">Classes in the LMS routine</h2>
      <p className="mt-1 text-xs text-foreground-subtle">
        Class 01–05 = the batch&apos;s classes in routine order. A class counts as over 3 hours after it starts — a
        longer duration in Routine extends it, status &quot;completed&quot; ends it. Students get the PDF after that.
        Teachers open only the classes they are assigned to in Routine.
      </p>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      {view && !view.batch && (
        <p className="mt-3 text-sm text-danger">No LMS batch is linked to the Research Foundation Course program yet.</p>
      )}
      {view?.batch && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-foreground-subtle">
              <tr>
                <th className="py-2 pr-3">Slides</th>
                <th className="py-2 pr-3">LMS class</th>
                <th className="py-2 pr-3">Starts</th>
                <th className="py-2 pr-3">Teacher</th>
                <th className="py-2">Student PDF</th>
              </tr>
            </thead>
            <tbody>
              {view.classes.map((c) => (
                <tr key={c.slug} className="border-t border-border">
                  <td className="py-2 pr-3 font-semibold text-foreground">Class {String(c.number).padStart(2, '0')}</td>
                  <td className="py-2 pr-3 text-foreground-muted">{c.title ?? <span className="text-danger">not in routine</span>}</td>
                  <td className="py-2 pr-3 text-foreground-muted">{dhaka(c.startsAt)}</td>
                  <td className="py-2 pr-3 text-foreground-muted">{c.teachers.join(', ') || '—'}</td>
                  <td className="py-2 text-foreground-muted">
                    {c.finished ? (
                      <span className="font-semibold text-accent">Available</span>
                    ) : c.endsAt ? (
                      `after ${dhaka(c.endsAt)}`
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-foreground-subtle">
            Batch: {view.batch.name} ({view.batch.code})
          </p>
        </div>
      )}
    </section>
  );
}

export default function ClassroomAdmin({ classes }: { classes: { id: string; label: string; tabs: Tab[] }[] }) {
  const [cls, setCls] = useState(classes[classes.length - 1].id);
  const [tab, setTab] = useState('ice');
  const current = classes.find((c) => c.id === cls)!;
  const t = current.tabs.find((x) => x.id === tab) ?? current.tabs[0];

  return (
    <div className="mx-auto max-w-4xl px-1 py-2">
      <PresenterAccess allowed />
      <ClassMapping />

      <div className="mb-3 flex flex-wrap gap-2">
        {classes.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCls(c.id)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors',
              cls === c.id ? 'border-accent! bg-accent-soft text-accent' : 'border-border text-foreground-muted hover:border-accent!',
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div role="tablist" className="mb-6 flex flex-wrap gap-1.5 rounded-2xl border border-border bg-surface p-1.5">
        {current.tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={t.id === x.id}
            onClick={() => setTab(x.id)}
            className={cn(
              'flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
              t.id === x.id ? 'bg-accent text-white shadow-sm' : 'text-foreground-muted hover:bg-surface-muted',
            )}
          >
            {x.label}
          </button>
        ))}
      </div>

      {t.type === 'icebreaker' ? (
        <IcebreakerAdmin key={t.slug} slug={t.slug} title={t.title} slideHref={t.slideHref} joinPath={t.joinPath} />
      ) : (
        <ActivityAdmin key={t.slug} slug={t.slug} title={t.title} slideHref={t.slideHref} joinPath={t.joinPath} />
      )}
    </div>
  );
}
