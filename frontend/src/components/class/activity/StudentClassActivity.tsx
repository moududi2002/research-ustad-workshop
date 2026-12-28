// frontend/src/components/class/activity/StudentClassActivity.tsx
//
// Class Activity menu of a student: the group activities that are open after
// the class. The activity itself is the same page the QR code opens.

'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi';

import GroupStudent from '@/components/fc-batch01/live/groups/GroupStudent';
import { CLASS02_PAPERS } from '@/data/fc-batch01/class-02/paper-pack';
import type { C2Paper } from '@/data/fc-batch01/class-02/slide-types';
import type { GroupActivityItem } from '@/data/fc-batch01/live/group-types';
import { apiError } from '@/lib/class/classApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { groupActivities, useGroupStudent } from '@/lib/fc-batch01/group-client';
import { EmptyBox, ErrorBox, Pill } from '../assess/AssessUi';

const PATH = '/class/student/class-activity';

// Papers of each activity (the end of its slug is the same in every batch).
const PAPERS: Record<string, C2Paper[]> = { 'class02-activity3': CLASS02_PAPERS };
const papersOf = (slug: string) => Object.entries(PAPERS).find(([end]) => slug.endsWith(end))?.[1] ?? [];

function status(a: GroupActivityItem) {
  if (a.phase === 'work') {
    if (a.group?.submitted) return <Pill tone="submitted" />;
    return <Pill tone="todo">{a.group ? 'Not submitted yet' : 'Choose a group'}</Pill>;
  }
  if (a.phase === 'vote') return <Pill tone={a.voted ? 'submitted' : 'open'}>{a.voted ? 'You voted' : 'Vote now'}</Pill>;
  return <Pill tone="closed">Finished</Pill>;
}

export default function StudentClassActivity() {
  const wanted = useSearchParams().get('activity');
  const [items, setItems] = useState<GroupActivityItem[] | null>(null);
  const [error, setError] = useState('');

  // Read again after coming back to the list, so that its status is current.
  useEffect(() => {
    groupActivities()
      .then((list) => {
        setItems(list);
        setError('');
      })
      .catch((err) => setError(err instanceof Error ? err.message : apiError(err, 'Unable to load the activities.')));
  }, [wanted]);

  // One open activity needs no list.
  const open = items?.find((a) => a.slug === wanted) ?? (items?.length === 1 ? items[0] : null);

  return (
    <>
      {open && items!.length > 1 && (
        <Link href={PATH} className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
          <FiArrowLeft aria-hidden="true" /> All activities
        </Link>
      )}
      <h1 className="font-display text-2xl font-extrabold text-[#263D55]">{open ? open.title : 'Class Activity'}</h1>
      <p className="mb-5 mt-1 text-sm text-slate-500">
        {open ? `${open.course} · ${open.batch} · ${open.classLabel}` : 'Group activities from your classes.'}
      </p>

      <ErrorBox message={error} />
      {!items && !error && <p className="text-sm text-slate-500">Loading...</p>}
      {items?.length === 0 && <EmptyBox>No activity is open right now.</EmptyBox>}

      {open ? (
        <Activity key={open.slug} item={open} />
      ) : (
        <ul className="space-y-3">
          {items?.map((a) => (
            <li key={a.slug}>
              <Link
                href={`${PATH}?activity=${a.slug}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft hover:border-[#3A5A78]/40"
              >
                <span>
                  <span className="block text-xs font-semibold text-[#3A5A78]">{a.batch} · {a.classLabel}</span>
                  <span className="block font-bold text-slate-900">{a.title}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {status(a)} {a.phase === 'work' && a.homework && `Submit by ${formatDhaka(a.homework.dueAt)}`}
                  </span>
                </span>
                <FiArrowRight aria-hidden="true" className="text-[#3A5A78]" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Activity({ item }: { item: GroupActivityItem }) {
  const live = useGroupStudent(item.slug);
  if (live.mode === 'loading') return <p className="text-sm text-slate-500">Loading...</p>;
  if (live.mode === 'off') return <ErrorBox message="The activity could not be loaded. Please refresh the page." />;
  return <GroupStudent slug={item.slug} heading={item.title} sub={item.classLabel} papers={papersOf(item.slug)} live={live} embedded />;
}
