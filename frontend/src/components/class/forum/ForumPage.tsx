// frontend/src/components/class/forum/ForumPage.tsx
//
// Batch forum for every role. The address decides what is open:
//   ?batch=<id>               a batch
//   ?batch=<id>&thread=<id>   one thread (the bell links here)

'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { FiMessageSquare, FiPlus, FiRefreshCw, FiSearch } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  getForumBatches,
  getForumThreads,
  type ForumBatch,
  type ForumFilter,
  type ForumList,
} from '@/lib/class/classCommunityApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import Avatar from '../shared/Avatar';
import { timeAgo } from '../shared/NotificationBell';
import ThreadFormModal from './ThreadFormModal';
import ThreadView from './ThreadView';
import { RoleBadge, ThreadFlags } from './forumUi';
import { defaultBatchId } from '@/lib/class/defaultBatch';

const FILTERS: { key: ForumFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'mine', label: 'My threads' },
];

export default function ForumPage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const batchParam = params.get('batch') ?? '';
  const threadId = params.get('thread') ?? '';

  const [batches, setBatches] = useState<ForumBatch[] | null>(null);
  const [batchId, setBatchId] = useState('');
  const [filter, setFilter] = useState<ForumFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ForumList | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  // Batches this person can open.
  useEffect(() => {
    getForumBatches()
      .then((rows) => setBatches(rows))
      .catch((err) => {
        setBatches([]);
        setError(apiError(err, 'Unable to load the forum.'));
      });
  }, []);

  // The batch comes from the address (bell link) or the first batch.
  useEffect(() => {
    if (!batches) return;

    const wanted = batches.find((b) => b.slug === batchParam || b.id === batchParam)?.id;

    setBatchId((current) => wanted ?? (batches.some((b) => b.id === current) ? current : defaultBatchId(batches)));
  }, [batches, batchParam]);

  // Search waits a moment after typing.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchText.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchText]);

  const load = useCallback(async () => {
    if (!batchId) return;

    setLoading(true);
    setError('');

    try {
      setData(await getForumThreads(batchId, { search, filter, page }));
    } catch (err) {
      setError(apiError(err, 'Unable to load the threads.'));
    } finally {
      setLoading(false);
    }
  }, [batchId, search, filter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const go = (id: string, thread?: string) =>
    router.push(`${pathname}?batch=${batches?.find((b) => b.id === id)?.slug ?? id}${thread ? `&thread=${thread}` : ''}`, { scroll: false });

  const batch = batches?.find((b) => b.id === batchId);

  if (batches && threadId) {
    return (
      <ThreadView
        threadId={threadId}
        onBack={() => go(batchId)}
        onChanged={() => void load()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Forum</h1>
          <p className="mt-1 text-sm text-slate-500">Ask questions and help each other. Everyone in the batch can read it.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {batches && batches.length > 0 && (
            <select
              aria-label="Batch"
              value={batchId}
              onChange={(e) => {
                setPage(1);
                go(e.target.value);
              }}
              className="max-w-[18rem] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-hidden"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>{b.code} · {b.courseTitle}</option>
              ))}
            </select>
          )}
          <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            disabled={!batchId}
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-50"
          >
            <FiPlus aria-hidden="true" /> New thread
          </button>
        </div>
      </div>

      <ErrorBox message={error} />

      {!batches && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {batches && batches.length === 0 && !error && (
        <EmptyBox>There is no batch forum available for you yet.</EmptyBox>
      )}

      {batchId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-soft">
          <div className="flex flex-wrap gap-1">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setFilter(item.key);
                  setPage(1);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  filter === item.key ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-[#F5F8FB]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <label className="relative">
            <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              maxLength={80}
              placeholder="Search threads"
              aria-label="Search threads"
              className="w-56 rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-hidden focus:border-[#3A5A78]"
            />
          </label>
        </div>
      )}

      {data && data.rows.length === 0 && (
        <EmptyBox>
          {search || filter !== 'all' ? 'No thread matches this view.' : 'No thread yet. Be the first to ask a question.'}
        </EmptyBox>
      )}

      {data && data.rows.length > 0 && (
        <ul className="space-y-3">
          {data.rows.map((thread) => (
            <li key={thread.id}>
              <button
                type="button"
                onClick={() => go(batchId, thread.id)}
                className={`block w-full rounded-2xl border bg-white p-5 text-left shadow-soft transition hover:border-[#3A5A78] ${
                  thread.pinned ? 'border-[#C99589]' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <ThreadFlags pinned={thread.pinned} locked={thread.locked} resolved={thread.resolved} />
                </div>
                <p className="mt-1 wrap-break-word font-bold text-slate-900">{thread.title}</p>
                <p className="mt-1 line-clamp-2 wrap-break-word text-sm text-slate-500">{thread.body}</p>
                <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <Avatar userId={thread.authorId} name={thread.authorName} avatar={thread.avatar} size={32} />
                  <span className="font-semibold text-slate-700">{thread.authorName}</span>
                  <RoleBadge role={thread.authorRole} />
                  <span title={formatDhaka(thread.lastPostAt)}>· active {timeAgo(thread.lastPostAt)}</span>
                  <span className="ml-auto inline-flex items-center gap-1.5 font-bold text-[#3A5A78]">
                    <FiMessageSquare aria-hidden="true" /> {thread.replies}
                  </span>
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}

      {data && data.total > data.pageSize && (
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>
            Page {data.page} of {Math.ceil(data.total / data.pageSize)} · {data.total} threads
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-semibold disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= Math.ceil(data.total / data.pageSize)}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {creating && batch && (
        <ThreadFormModal
          batchId={batch.id}
          batchCode={batch.code}
          thread={null}
          onClose={() => setCreating(false)}
          onSaved={(id) => {
            setCreating(false);
            go(batch.id, id);
          }}
        />
      )}
    </div>
  );
}