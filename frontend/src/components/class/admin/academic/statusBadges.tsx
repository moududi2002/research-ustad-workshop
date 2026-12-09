// frontend/src/components/class/admin/academic/statusBadges.tsx

import type {
  BatchStatus,
  CourseStatus,
  EnrollmentStatus,
  SessionStatus,
} from '@/lib/class/classAcademicApi';

const TONES: Record<string, string> = {
  published: 'bg-emerald-50 text-emerald-700',
  running: 'bg-emerald-50 text-emerald-700',
  active: 'bg-emerald-50 text-emerald-700',
  scheduled: 'bg-sky-50 text-sky-700',
  upcoming: 'bg-sky-50 text-sky-700',
  draft: 'bg-slate-100 text-slate-600',
  archived: 'bg-slate-100 text-slate-500',
  completed: 'bg-indigo-50 text-indigo-700',
  suspended: 'bg-amber-50 text-amber-700',
  cancelled: 'bg-red-50 text-red-700',
  dropped: 'bg-red-50 text-red-700',
};

export function StatusBadge({
  status,
}: {
  status: CourseStatus | BatchStatus | SessionStatus | EnrollmentStatus;
}) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-bold capitalize ${
        TONES[status] ?? 'bg-slate-100 text-slate-600'
      }`}
    >
      {status}
    </span>
  );
}