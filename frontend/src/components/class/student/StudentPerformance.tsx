// frontend/src/components/class/student/StudentPerformance.tsx
//
// "My performance": grade, chart and result PDF of each of my batches.

'use client';

import { useEffect, useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { getMyPerformance, type BatchPerformance } from '@/lib/class/classPerformanceApi';
import { EmptyBox, ErrorBox } from '../assess/AssessUi';
import PerformanceView from '../shared/PerformanceView';

export default function StudentPerformance() {
  const [batches, setBatches] = useState<BatchPerformance[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyPerformance()
      .then(setBatches)
      .catch((err) => setError(apiError(err, 'Unable to load your performance.')));
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#263D55]">My performance</h1>
        <p className="mt-1 text-sm text-slate-500">Your grade, marks over time and attendance in each course.</p>
      </div>

      <ErrorBox message={error} />

      {!batches && !error && (
        <div className="flex h-24 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {batches && batches.length === 0 && <EmptyBox>You are not in a course yet.</EmptyBox>}

      {batches?.map((data) => (
        <PerformanceView key={data.batch.id} data={data} />
      ))}
    </div>
  );
}