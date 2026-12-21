// frontend/src/components/class/admin/routine/RoutineManager.tsx
//
// Admin: set the time and the live link of every class of a batch.

'use client';

import { useCallback, useEffect, useState } from 'react';
import { FiAlertCircle, FiCheckCircle, FiClock, FiEdit2, FiRefreshCw, FiUser } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatDhaka } from '@/lib/class/dhakaTime';
import {
  getBatchRoutine,
  listRoutineBatches,
  type BatchRoutine,
  type RoutineBatchOption,
  type RoutineRow,
} from '@/lib/class/classRoutineApi';
import { StatusBadge } from '../academic/statusBadges';
import TeacherLinks, { routineTeachers } from '../../shared/TeacherLinks';
import RoutineEditModal from './RoutineEditModal';
import { defaultBatchId } from '@/lib/class/defaultBatch';

export default function RoutineManager() {
  const [batches, setBatches] = useState<RoutineBatchOption[]>([]);
  const [batchId, setBatchId] = useState('');
  const [data, setData] = useState<BatchRoutine | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<RoutineRow | null>(null);

  useEffect(() => {
    listRoutineBatches()
      .then((rows) => {
        setBatches(rows);
        setBatchId(defaultBatchId(rows));
        if (!rows.length) setLoading(false);
      })
      .catch((err) => {
        setError(apiError(err, 'Unable to load batches.'));
        setLoading(false);
      });
  }, []);

  const load = useCallback(async () => {
    if (!batchId) return;

    setLoading(true);
    setError('');

    try {
      setData(await getBatchRoutine(batchId));
    } catch (err) {
      setError(apiError(err, 'Unable to load the routine.'));
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Routine &amp; class links</h1>
          <p className="mt-1 text-sm text-slate-500">
            Set when each class happens and add its Zoom / Meet link. Times are Bangladesh time.
          </p>
        </div>

        <div className="flex gap-2">
          <select
            aria-label="Batch"
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="max-w-[18rem] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-hidden"
          >
            {batches.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.code} · {batch.courseTitle}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => void load()} title="Refresh" className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {batches.length === 0 && !loading && !error && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Create a batch and its classes first (Courses menu).
        </div>
      )}

      {data && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
          {data.rows.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">This batch has no classes yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-[#F5F8FB] text-xs font-bold uppercase tracking-wide text-slate-500">
                  <tr>
                    {['Class', 'Time', 'Status', 'Class link', 'Actions'].map((name) => (
                      <th key={name} scope="col" className="px-5 py-3.5">{name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F5F8FB]/60">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{row.title}</p>
                        <p className="text-xs text-slate-500">{row.moduleTitle}</p>
                        {row.teachers.length > 0 && (
                          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-400">
                            <FiUser aria-hidden="true" /> <TeacherLinks teachers={routineTeachers(row)} />
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        {row.startsAt ? (
                          <span className="inline-flex items-center gap-1.5">
                            <FiClock aria-hidden="true" /> {formatDhaka(row.startsAt)}
                            {row.durationMinutes ? ` · ${row.durationMinutes} min` : ''}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-amber-700">
                            <FiAlertCircle aria-hidden="true" /> Time not set
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4"><StatusBadge status={row.status} /></td>
                      <td className="px-5 py-4 text-xs">
                        {row.meetingUrl ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                            <FiCheckCircle aria-hidden="true" /> Added
                          </span>
                        ) : (
                          <span className="text-slate-400">Not added</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <button type="button" onClick={() => setEditing(row)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                          <FiEdit2 aria-hidden="true" /> Set time &amp; link
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {editing && (
        <RoutineEditModal
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}
    </div>
  );
}