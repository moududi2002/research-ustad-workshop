// frontend/src/components/class/assess/StudentPerformanceModal.tsx
//
// A teacher / admin opens one student: grade, chart, result PDF.

'use client';

import { useEffect, useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { getStudentPerformance, type BatchPerformance } from '@/lib/class/classPerformanceApi';
import ModalFrame from '../shared/ModalFrame';
import PerformanceView from '../shared/PerformanceView';
import { ErrorBox } from './AssessUi';

export default function StudentPerformanceModal({
  batchId,
  userId,
  name,
  onClose,
}: {
  batchId: string;
  userId: string;
  name: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<BatchPerformance | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getStudentPerformance(batchId, userId)
      .then(setData)
      .catch((err) => setError(apiError(err, 'Unable to load this student.')));
  }, [batchId, userId]);

  return (
    <ModalFrame
      eyebrow="Student performance"
      title={name}
      wide
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
          Close
        </button>
      }
    >
      <ErrorBox message={error} />

      {!data && !error && (
        <div className="flex h-24 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {data && <PerformanceView data={data} staffUserId={userId} heading={false} />}
    </ModalFrame>
  );
}