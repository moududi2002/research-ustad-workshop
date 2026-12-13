// frontend/src/components/class/student/NextClassCard.tsx
//
// The next class with a countdown. The "Join class" button appears when the
// server says the join window is open (15 minutes before the start).

'use client';

import { FiClock, FiExternalLink, FiKey, FiLock, FiVideo } from 'react-icons/fi';

import { formatClock } from '@/lib/class/classTime';
import { formatDhaka } from '@/lib/class/dhakaTime';
import type { StudentRoutineRow } from '@/lib/class/classRoutineApi';
import Countdown from '../shared/Countdown';
import JoinClassButton from '../shared/JoinClassButton';

// First class that has not ended yet.
export function pickNextClass(rows: StudentRoutineRow[], nowMs: number) {
  return rows.find(
    (row) =>
      row.status === 'scheduled' &&
      row.join.endsAt &&
      new Date(row.join.endsAt).getTime() > nowMs,
  );
}

export function JoinButton({ row, compact = false }: { row: StudentRoutineRow; compact?: boolean }) {
  if (row.join.open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <JoinClassButton
          sessionId={row.id}
          className={`inline-flex items-center gap-2 rounded-xl bg-[#C99589] font-bold text-[#263D55] transition hover:bg-[#F0C9BE] ${
            compact ? 'px-4 py-2 text-xs' : 'px-6 py-3 text-sm'
          }`}
        >
          <FiVideo aria-hidden="true" /> Join class <FiExternalLink aria-hidden="true" />
        </JoinClassButton>
        {row.join.passcode && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-80">
            <FiKey aria-hidden="true" /> Passcode: {row.join.passcode}
          </span>
        )}
      </div>
    );
  }

  return (
    <p className="inline-flex items-center gap-2 text-xs font-semibold opacity-80">
      <FiLock aria-hidden="true" />
      {row.hasLink
        ? `The class link appears at ${formatClock(row.join.opensAt)} (15 minutes before the class).`
        : 'The class link has not been added yet.'}
    </p>
  );
}

export default function NextClassCard({
  row,
  nowMs,
}: {
  row: StudentRoutineRow | undefined;
  nowMs: number;
}) {
  if (!row) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-soft">
        No upcoming class is scheduled right now.
      </section>
    );
  }

  const started = new Date(row.startsAt).getTime() <= nowMs;

  return (
    <section className="rounded-2xl bg-[#263D55] p-6 text-white shadow-card sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
        {started ? 'Class is live' : 'Next class'}
      </p>
      <h2 className="mt-2 font-display text-xl font-extrabold sm:text-2xl">{row.title}</h2>
      <p className="mt-1 text-sm text-slate-300">
        {row.courseTitle} · {row.batchCode} · {row.moduleTitle}
      </p>
      <p className="mt-2 inline-flex items-center gap-2 text-sm text-slate-200">
        <FiClock aria-hidden="true" /> {formatDhaka(row.startsAt)}
        {row.durationMinutes ? ` · ${row.durationMinutes} min` : ''}
      </p>

      {!started && (
        <div className="mt-5">
          <Countdown targetIso={row.startsAt} nowMs={nowMs} />
        </div>
      )}

      <div className="mt-5">
        <JoinButton row={row} />
      </div>
    </section>
  );
}