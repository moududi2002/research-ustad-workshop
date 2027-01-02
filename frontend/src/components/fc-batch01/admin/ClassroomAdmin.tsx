// src/components/fc-batch01/admin/ClassroomAdmin.tsx
//
// Classroom Management (LMS admin): the old /admin/fc-batch01 panel of the
// class site — each class's live ice-breaker and activities — plus which
// LMS class (routine) each slide deck belongs to.
'use client';

import { useEffect, useMemo, useState } from 'react';
import IcebreakerAdmin from '@/components/fc-batch01/admin/IcebreakerAdmin';
import ActivityAdmin from '@/components/fc-batch01/admin/ActivityAdmin';
import GroupMonitor from '@/components/fc-batch01/admin/GroupMonitor';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import {
  classroomCourse,
  classroomManaged,
  type ClassroomCourseView,
  type ClassroomManaged,
} from '@/lib/class/classClassroomApi';
import { apiError } from '@/lib/class/classApi';
import { cn } from '@/lib/utils';
import type { DeckSlideInfo } from '@/components/usa-undergrad/adminTabs';
import DeckSettingsCard from './DeckSettingsCard';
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

function ClassMapping({ courseKey, version }: { courseKey: string; version: number }) {
  const [view, setView] = useState<ClassroomCourseView | null>(null);
  const [error, setError] = useState('');

  // version: read again after a slide setting is saved
  useEffect(() => {
    setError('');
    classroomCourse(courseKey)
      .then(setView)
      .catch((e) => setError(apiError(e, 'Could not load the classes.')));
  }, [courseKey, version]);

  return (
    <section className="mb-8 rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-lg font-semibold text-foreground">Classes in the LMS routine</h2>
      <p className="mt-1 text-xs text-foreground-subtle">
        Slides = the batch&apos;s classes in routine order. A class counts as over 3 hours after it starts — a
        longer duration in Routine extends it, status &quot;completed&quot; ends it. Students get the PDF after that.
        Teachers open only the classes they are assigned to in Routine.
      </p>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      {view && !view.batch && (
        <p className="mt-3 text-sm text-danger">No LMS batch is linked to this course&apos;s program yet.</p>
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
                  <td className="py-2 pr-3 font-semibold text-foreground">
                    {c.label ?? `Class ${String(c.number).padStart(2, '0')}`}
                  </td>
                  <td className="py-2 pr-3 text-foreground-muted">{c.title ?? <span className="text-danger">not in routine</span>}</td>
                  <td className="py-2 pr-3 text-foreground-muted">{dhaka(c.startsAt)}</td>
                  <td className="py-2 pr-3 text-foreground-muted">{c.teachers.join(', ') || '—'}</td>
                  <td className="py-2 text-foreground-muted">
                    {view.deck?.studentPdf === false ? (
                      'Off in Slide settings'
                    ) : c.finished ? (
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

// Activities that can run in virtual groups (Activity 03 of Class 02 and 03, every batch).
const hasGroups = (slug: string) => /-class0[23]-activity3$/.test(slug);

type ClassTabs = { id: string; label: string; tabs: Tab[] }[];

const pill = (on: boolean) =>
  cn(
    'rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors',
    on ? 'border-accent! bg-accent-soft text-accent' : 'border-border text-foreground-muted hover:border-accent!',
  );

// Course → batch selector. Batch-01 (first in the list) is selected first;
// other batches are picked by hand.
export default function ClassroomAdmin({
  courses,
  decks = {},
}: {
  courses: Record<string, ClassTabs>;
  /** slide lists of the courses with slide settings */
  decks?: Record<string, DeckSlideInfo[]>;
}) {
  const [managed, setManaged] = useState<ClassroomManaged[] | null>(null);
  const [error, setError] = useState('');
  const [key, setKey] = useState('');

  useEffect(() => {
    classroomManaged()
      .then((list) => {
        const usable = list.filter((m) => courses[m.key]?.length);
        setManaged(usable);
        if (usable.length) setKey(usable[0].key);
      })
      .catch((e) => setError(apiError(e, 'Could not load the courses.')));
  }, [courses]);

  const names = useMemo(() => [...new Set((managed ?? []).map((m) => m.course))], [managed]);
  const current = managed?.find((m) => m.key === key);
  const batches = (managed ?? []).filter((m) => m.course === current?.course);

  const pickCourse = (course: string) => {
    const list = (managed ?? []).filter((m) => m.course === course);
    if (list.length) setKey(list[0].key);
  };

  return (
    <div className="mx-auto max-w-4xl px-1 py-2">
      <PresenterAccess allowed />

      <section className="mb-6 rounded-2xl border border-border bg-surface p-5">
        {error && <p className="text-sm text-danger">{error}</p>}
        {!error && !managed && <p className="text-sm text-foreground-subtle">Loading courses…</p>}
        {managed && managed.length === 0 && <p className="text-sm text-foreground-subtle">No classroom course yet.</p>}
        {current && (
          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-foreground-subtle">Course</p>
              <div className="flex flex-wrap gap-2">
                {names.map((n) => (
                  <button key={n} type="button" onClick={() => pickCourse(n)} className={pill(n === current.course)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-foreground-subtle">Batch</p>
              <div className="flex flex-wrap gap-2">
                {batches.map((b) => (
                  <button key={b.key} type="button" onClick={() => setKey(b.key)} className={pill(b.key === key)}>
                    {b.batch}
                  </button>
                ))}
              </div>
            </div>
            <a href={current.href} className="inline-block text-xs font-medium text-accent underline underline-offset-4">
              Open the classroom of {current.batch}
            </a>
          </div>
        )}
      </section>

      {current && (
        <BatchClassroom
          key={current.key}
          courseKey={current.key}
          heading={`${current.course} · ${current.batch}`}
          classes={courses[current.key]}
          deck={decks[current.key]}
        />
      )}
    </div>
  );
}

function BatchClassroom({
  courseKey,
  heading,
  classes,
  deck,
}: {
  courseKey: string;
  heading: string;
  classes: ClassTabs;
  deck?: DeckSlideInfo[];
}) {
  const [cls, setCls] = useState(classes[classes.length - 1].id);
  const [tab, setTab] = useState('ice');
  const [saved, setSaved] = useState(0);
  const current = classes.find((c) => c.id === cls) ?? classes[0];
  const t = current.tabs.find((x) => x.id === tab) ?? current.tabs[0];

  return (
    <>
      <ClassMapping courseKey={courseKey} version={saved} />
      {deck && <DeckSettingsCard courseKey={courseKey} slides={deck} onSaved={() => setSaved((n) => n + 1)} />}

      <div className="mb-3 flex flex-wrap gap-2">
        {classes.map((c) => (
          <button key={c.id} type="button" onClick={() => setCls(c.id)} className={pill(cls === c.id)}>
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

      {t && t.type === 'icebreaker' ? (
        <IcebreakerAdmin key={t.slug} heading={heading} slug={t.slug} title={t.title} slideHref={t.slideHref} joinPath={t.joinPath} />
      ) : t && hasGroups(t.slug) ? (
        <GroupMonitor
          key={t.slug}
          heading={heading}
          slug={t.slug}
          title={t.title}
          slideHref={t.slideHref}
          joinPath={t.joinPath}
          canReset
          simple={<ActivityAdmin heading={heading} slug={t.slug} title={t.title} slideHref={t.slideHref} joinPath={t.joinPath} />}
        />
      ) : t ? (
        <ActivityAdmin key={t.slug} heading={heading} slug={t.slug} title={t.title} slideHref={t.slideHref} joinPath={t.joinPath} />
      ) : null}
    </>
  );
}
