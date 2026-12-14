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
import type { AvatarInfo } from '@/lib/class/classProfileApi';
import Avatar from '../shared/Avatar';

export default function StudentPerformanceModal({
  batchId,
  userId,
  name,
  avatar,
  studentId,
  onClose,
}: {
  batchId: string;
  userId: string;
  name: string;
  avatar?: AvatarInfo;
  studentId?: string | null;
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
      <div className="flex items-center gap-3 rounded-2xl bg-[#F5F8FB] p-3">
        <Avatar userId={userId} name={name} avatar={avatar} size={48} />
        <div className="min-w-0">
          <p className="truncate font-bold text-[#263D55]">{name}</p>
          {studentId && <p className="font-mono text-xs text-slate-500">{studentId}</p>}
        </div>
      </div>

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