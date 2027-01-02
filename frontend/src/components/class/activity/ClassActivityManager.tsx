// frontend/src/components/class/activity/ClassActivityManager.tsx
//
// Class Activity menu of admins and teachers. An admin opens a group activity
// for the students after the class, with a deadline (3 days by default).
// Teachers see the progress and the answers of their own class.

'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiExternalLink, FiRefreshCw } from 'react-icons/fi';

import type { GroupActivityItem } from '@/data/fc-batch01/live/group-types';
import { formatDhaka, fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import { groupActivities, groupControl, groupHomework } from '@/lib/fc-batch01/group-client';
import { EmptyBox, ErrorBox, Pill } from '../assess/AssessUi';

const DEFAULT_DAYS = 3;
const messageOf = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Please try again.');

export default function ClassActivityManager() {
  const [items, setItems] = useState<GroupActivityItem[] | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await groupActivities());
      setError('');
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Class Activity</h1>
          <p className="mt-1 text-sm text-slate-500">Open a group activity after the class, so that every student can take part.</p>
        </div>
        <button type="button" onClick={() => void load()} title="Refresh" aria-label="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
          <FiRefreshCw className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <ErrorBox message={error} />
      {!items && !error && <p className="text-sm text-slate-500">Loading...</p>}
      {items?.length === 0 && <EmptyBox>There is no group activity in your classes.</EmptyBox>}
      <ul className="space-y-4">
        {items?.map((a) => (
          <li key={a.slug}>
            <ActivityCard item={a} onChanged={load} />
          </li>
        ))}
      </ul>
    </>
  );
}

function statusOf(a: GroupActivityItem): [string, string] {
  if (!a.homework) return a.phase === 'idle' ? ['not_started', 'Not used in class yet'] : ['draft', 'Not open in the LMS'];
  if (a.phase === 'work') return ['open', 'Open for answers'];
  if (a.phase === 'vote') return ['waiting', 'Voting is open'];
  return ['closed', 'Finished'];
}

const primary = 'rounded-xl bg-[#3A5A78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50';
const plain = 'rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50';

function ActivityCard({ item: a, onChanged }: { item: GroupActivityItem; onChanged: () => Promise<void> }) {
  const { stats, monitorHref, canManage } = a.staff!;
  const [busy, setBusy] = useState(false);
  // Deadline form: closed when null.
  const [due, setDue] = useState<string | null>(null);
  const [tone, label] = statusOf(a);
  const working = Boolean(a.homework) && a.phase === 'work';

  async function run(work: () => Promise<unknown>, done: string, ask?: string) {
    if (busy || (ask && !window.confirm(ask))) return;
    setBusy(true);
    try {
      await work();
      toast.success(done);
      setDue(null);
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      await onChanged();
      setBusy(false);
    }
  }

  function saveDue() {
    const iso = fromDhakaInput(due ?? '');
    if (!iso) {
      toast.error('Please choose a deadline.');
      return;
    }
    void run(() => groupHomework(a.slug, working ? 'due' : 'open', iso), working ? 'Deadline changed.' : 'The activity is open for students.');
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#3A5A78]">{a.course} · {a.batch} · {a.classLabel}</p>
          <h2 className="mt-0.5 font-display text-lg font-bold text-[#263D55]">{a.title}</h2>
          {working && <p className="mt-1 text-sm text-slate-600">Deadline: <strong>{formatDhaka(a.homework!.dueAt)}</strong></p>}
        </div>
        <Pill tone={tone}><span className="normal-case">{label}</span></Pill>
      </div>

      <p className="mt-3 text-sm text-slate-600">
        {stats.seated} students in {stats.groups} groups · {stats.submitted} submitted · {stats.votes} votes
      </p>

      {canManage && !a.homework && a.phase !== 'idle' && due === null && (
        <p className="mt-3 rounded-xl bg-[#F5F8FB] p-3 text-sm leading-6 text-slate-600">
          Groups from the class stay together and can improve their answer. Students without a group choose one. Each group submits only
          once{a.slug.endsWith('-class02-activity3') && ' and then sees the answer key'}. Voting opens by itself at the deadline.
        </p>
      )}

      {due !== null && (
        <form
          className="mt-4 flex flex-wrap items-end gap-3 rounded-xl bg-[#F5F8FB] p-4"
          onSubmit={(e) => {
            e.preventDefault();
            saveDue();
          }}
        >
          <label className="text-sm font-semibold text-slate-700">
            Deadline (Bangladesh time)
            <input
              type="datetime-local"
              required
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="mt-1 block rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
            />
          </label>
          <button type="submit" disabled={busy} className={primary}>{working ? 'Save deadline' : 'Open now'}</button>
          <button type="button" disabled={busy} onClick={() => setDue(null)} className={plain}>Cancel</button>
        </form>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {canManage && due === null && (
          <>
            {!a.homework && a.phase !== 'idle' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setDue(toDhakaInput(new Date(Date.now() + DEFAULT_DAYS * 86_400_000).toISOString()))}
                className={primary}
              >
                Open for students
              </button>
            )}
            {working && (
              <>
                <button type="button" disabled={busy} onClick={() => setDue(toDhakaInput(a.homework!.dueAt))} className={plain}>Change deadline</button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => groupHomework(a.slug, 'close'),
                      'Voting is open.',
                      'End the writing now and open the vote? No group can change its answer after this.',
                    )
                  }
                  className={plain}
                >
                  End now and open voting
                </button>
              </>
            )}
          </>
        )}
        {a.homework && a.phase === 'vote' && (
          <button type="button" disabled={busy} onClick={() => void run(() => groupControl(a.slug, 'end'), 'Students can see the results.', 'End the vote and show the results to the students?')} className={primary}>
            End voting and show results
          </button>
        )}
        {a.homework && a.phase === 'ended' && (
          <button type="button" disabled={busy} onClick={() => void run(() => groupControl(a.slug, 'vote'), 'Voting is open again.')} className={plain}>
            Open voting again
          </button>
        )}
        <a href={monitorHref} target="_blank" rel="noopener noreferrer" className={`${plain} inline-flex items-center gap-2`}>
          Groups and answers <FiExternalLink aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
