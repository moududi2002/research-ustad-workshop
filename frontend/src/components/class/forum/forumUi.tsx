// frontend/src/components/class/forum/forumUi.tsx
//
// Small shared pieces of the forum screens.

import { FiBookmark, FiCheckCircle, FiLock } from 'react-icons/fi';

import type { ForumRole } from '@/lib/class/classCommunityApi';

const ROLE_STYLE: Record<ForumRole, string> = {
  student: 'bg-slate-100 text-slate-600',
  teacher: 'bg-[#3A5A78]/10 text-[#263D55]',
  admin: 'bg-rose-50 text-[#B07468]',
};

const ROLE_TEXT: Record<ForumRole, string> = {
  student: 'Student',
  teacher: 'Teacher',
  admin: 'Admin',
};

export function RoleBadge({ role }: { role: ForumRole }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ROLE_STYLE[role]}`}>
      {ROLE_TEXT[role]}
    </span>
  );
}

export function ThreadFlags({
  pinned,
  locked,
  resolved,
}: {
  pinned: boolean;
  locked: boolean;
  resolved: boolean;
}) {
  return (
    <>
      {pinned && (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-[#B07468]">
          <FiBookmark aria-hidden="true" /> Pinned
        </span>
      )}
      {resolved && (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
          <FiCheckCircle aria-hidden="true" /> Resolved
        </span>
      )}
      {locked && (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
          <FiLock aria-hidden="true" /> Locked
        </span>
      )}
    </>
  );
}