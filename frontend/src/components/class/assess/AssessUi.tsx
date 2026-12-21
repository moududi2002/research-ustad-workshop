// frontend/src/components/class/assess/AssessUi.tsx
//
// Small shared pieces of the exam / assignment / results screens.

'use client';

import { useCallback, useEffect, useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { listAssessBatches, type AssessBatchOption } from '@/lib/class/classAssessApi';
import { useClassUser } from '../shared/ClassGuard';
import { defaultBatchId } from '@/lib/class/defaultBatch';

const TONES: Record<string, string> = {
  published: 'bg-emerald-50 text-emerald-700',
  open: 'bg-emerald-50 text-emerald-700',
  graded: 'bg-emerald-50 text-emerald-700',
  passed: 'bg-emerald-50 text-emerald-700',
  submitted: 'bg-indigo-50 text-indigo-700',
  waiting: 'bg-indigo-50 text-indigo-700',
  upcoming: 'bg-sky-50 text-sky-700',
  in_progress: 'bg-amber-50 text-amber-700',
  needs_review: 'bg-amber-50 text-amber-700',
  pending: 'bg-amber-50 text-amber-700',
  todo: 'bg-amber-50 text-amber-700',
  returned: 'bg-rose-50 text-rose-700',
  late: 'bg-amber-50 text-amber-700',
  draft: 'bg-slate-100 text-slate-600',
  closed: 'bg-slate-100 text-slate-600',
  not_started: 'bg-slate-100 text-slate-600',
  not_submitted: 'bg-slate-100 text-slate-600',
  missed: 'bg-red-50 text-red-700',
  failed: 'bg-red-50 text-red-700',
};

const LABELS: Record<string, string> = {
  in_progress: 'In progress',
  needs_review: 'Needs review',
  pending: 'Result pending',
  not_started: 'Not started',
  not_submitted: 'Not submitted',
  todo: 'To do',
  returned: 'Sent back',
};

export function Pill({ tone, children }: { tone: string; children?: React.ReactNode }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-bold capitalize ${
        TONES[tone] ?? 'bg-slate-100 text-slate-600'
      }`}
    >
      {children ?? LABELS[tone] ?? tone}
    </span>
  );
}

export function PageHeader({
  title,
  text,
  batches,
  batchId,
  onBatch,
  loading,
  onRefresh,
  action,
}: {
  title: string;
  text: string;
  batches: AssessBatchOption[];
  batchId: string;
  onBatch: (id: string) => void;
  loading: boolean;
  onRefresh: () => void;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#263D55]">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{text}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Batch"
          value={batchId}
          onChange={(e) => onBatch(e.target.value)}
          className="max-w-[18rem] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-hidden"
        >
          {batches.map((batch) => (
            <option key={batch.id} value={batch.id}>{batch.code} · {batch.courseTitle}</option>
          ))}
        </select>
        <button type="button" onClick={onRefresh} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
          <FiRefreshCw className={loading ? 'animate-spin' : ''} />
        </button>
        {action}
      </div>
    </div>
  );
}

export function EmptyBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
      {children}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {message}
    </p>
  );
}

/**
 * Loads the batches the user may use and the data of the selected batch.
 * Used by the three manager screens.
 */
export function useBatchData<T>(
  fetcher: (batchId: string) => Promise<T>,
  what: string,
  // Other screens (certificates) use their own list of batches.
  lister: () => Promise<AssessBatchOption[]> = listAssessBatches,
) {
  const user = useClassUser();

  const [batches, setBatches] = useState<AssessBatchOption[]>([]);
  const [batchId, setBatchId] = useState('');
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    lister()
      .then((rows) => {
        setBatches(rows);
        setBatchId(defaultBatchId(rows));
        if (!rows.length) setLoading(false);
      })
      .catch((err) => {
        setError(apiError(err, 'Unable to load batches.'));
        setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(async () => {
    if (!batchId) return;

    setLoading(true);
    setError('');

    try {
      setData(await fetcher(batchId));
    } catch (err) {
      setError(apiError(err, `Unable to load ${what}.`));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchId]);

  useEffect(() => {
    setData(null);
    void load();
  }, [load]);

  const noBatches = batches.length === 0 && !loading && !error;
  const noBatchText =
    user.role === 'teacher' ? 'No batch is assigned to you yet.' : 'Create a batch first (Courses menu).';

  return { batches, batchId, setBatchId, data, loading, error, load, noBatches, noBatchText };
}